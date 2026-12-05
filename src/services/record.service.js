import 'server-only';
import { db } from '@/lib/db';
import { audit } from '@/lib/audit';
import { AppError, denyAccess } from '@/lib/api';
import { ageFromBirth, dateOnlyToStr } from '@/lib/dates';
const cleanVitals = (v) =>
  v ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined)) : undefined;
const recordInclude = {
  diagnosis: true,
  addenda: { orderBy: { createdAt: 'asc' }, include: { doctor: { select: { fullName: true } } } },
};
function shapeRecord(r) {
  return {
    id: r.id,
    status: r.status,
    complaint: r.complaint,
    vitalSigns: r.vitalSigns ?? {},
    diagnosisId: r.diagnosisId,
    diagnosisCode: r.diagnosis?.code ?? null,
    diagnosisName: r.diagnosis?.name ?? null,
    diagnosisSim: r.diagnosisSim,
    treatment: r.treatment,
    prescriptionNote: r.prescriptionNote,
    finalizedAt: r.finalizedAt,
    updatedAt: r.updatedAt,
    addenda: r.addenda.map((a) => ({
      id: a.id,
      note: a.note,
      createdAt: a.createdAt,
      doctorName: a.doctor.fullName,
    })),
  };
}
async function loadVisit(visitId) {
  const v = await db.visit.findUnique({
    where: { id: visitId },
    include: {
      patient: true,
      ticket: { include: { schedule: { include: { doctor: { include: { specialty: true } } } } } },
    },
  });
  if (!v) throw new AppError(404, 'NOT_FOUND', 'Kunjungan tidak ditemukan.');
  return v;
}
export const visitSummary = (v) => ({
  id: v.id,
  date: dateOnlyToStr(v.ticket.queueDate),
  queueNumber: v.ticket.queueNumber,
  queueStatus: v.ticket.status,
  chiefComplaint: v.chiefComplaint,
  doctorId: v.ticket.schedule.doctorId,
  doctorName: v.ticket.schedule.doctor.fullName,
  specialty: v.ticket.schedule.doctor.specialty.name,
  patient: {
    id: v.patient.id,
    fullName: v.patient.fullName,
    medicalRecordNo: v.patient.medicalRecordNo,
    age: ageFromBirth(v.patient.birthDate),
    gender: v.patient.gender,
  },
});
/** Ambil rekam untuk satu kunjungan. Dokter: hanya miliknya. Admin: baca saja (tercatat di audit). Resepsionis: ditolak. */
export async function getByVisit(visitId, s, ip) {
  if (s.role === 'RESEPSIONIS') await denyAccess(s, ip, 'medical_records', visitId);
  const v = await loadVisit(visitId);
  if (s.role === 'DOKTER' && v.ticket.schedule.doctorId !== s.doctorId)
    await denyAccess(s, ip, 'medical_records', visitId);
  const rec = await db.medicalRecord.findUnique({ where: { visitId }, include: recordInclude });
  if (rec)
    await audit({ userId: s.userId, action: 'VIEW_RECORD', entity: 'medical_records', entityId: rec.id, ip });
  return {
    visit: visitSummary(v),
    record: rec ? shapeRecord(rec) : null,
    canEdit:
      s.role === 'DOKTER' && (!rec || rec.status === 'DRAFT') && v.ticket.status === 'SEDANG_DIPERIKSA',
  };
}
async function ownRecord(id, s, ip) {
  const r = await db.medicalRecord.findUnique({ where: { id } });
  if (!r) throw new AppError(404, 'NOT_FOUND', 'Rekam tidak ditemukan.');
  if (r.createdBy !== s.doctorId) await denyAccess(s, ip, 'medical_records', id); // TC-05
  return r;
}
const toData = (i) => ({
  ...(i.complaint !== undefined && { complaint: i.complaint }),
  ...(i.vitalSigns !== undefined && { vitalSigns: cleanVitals(i.vitalSigns) }),
  ...(i.diagnosisId !== undefined && { diagnosisId: i.diagnosisId }),
  ...(i.diagnosisSim !== undefined && { diagnosisSim: i.diagnosisSim }),
  ...(i.treatment !== undefined && { treatment: i.treatment }),
  ...(i.prescriptionNote !== undefined && { prescriptionNote: i.prescriptionNote }),
});
export async function createRecord(visitId, i, s, ip) {
  const v = await loadVisit(visitId);
  if (v.ticket.schedule.doctorId !== s.doctorId) await denyAccess(s, ip, 'visits', visitId);
  if (v.ticket.status !== 'SEDANG_DIPERIKSA') {
    throw new AppError(
      409,
      'NOT_EXAMINING',
      'Rekam hanya dapat diisi saat pasien berstatus Sedang diperiksa.',
    );
  }
  const exists = await db.medicalRecord.findUnique({ where: { visitId } });
  if (exists)
    throw new AppError(
      409,
      'RECORD_EXISTS',
      'Rekam untuk kunjungan ini sudah ada. Gunakan simpan perubahan.',
      { id: exists.id },
    );
  const r = await db.medicalRecord.create({
    data: { visitId, createdBy: s.doctorId, ...toData(i) },
  });
  await audit({ userId: s.userId, action: 'CREATE_RECORD', entity: 'medical_records', entityId: r.id, ip });
  return { id: r.id, status: r.status };
}
export async function updateRecord(id, i, s, ip) {
  const r = await ownRecord(id, s, ip);
  if (r.status === 'FINAL') {
    throw new AppError(
      409,
      'RECORD_FINAL',
      'Rekam sudah final dan tidak dapat diubah. Gunakan catatan tambahan (addendum).',
    );
  }
  await db.medicalRecord.update({ where: { id }, data: toData(i) });
  await audit({ userId: s.userId, action: 'UPDATE_RECORD', entity: 'medical_records', entityId: id, ip });
  return { id, status: 'DRAFT' };
}
/** FR-REK-02/03: kunci rekam dan otomatis selesaikan tiket antrean (BR-08), satu transaksi. */
export async function finalizeRecord(id, s, ip) {
  const r = await ownRecord(id, s, ip);
  if (r.status === 'FINAL') throw new AppError(409, 'RECORD_FINAL', 'Rekam sudah final.');
  if (!r.diagnosisSim?.trim() && !r.diagnosisId) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Isi diagnosis terlebih dahulu sebelum memfinalkan rekam.', {
      fields: { diagnosisSim: 'Diagnosis wajib diisi' },
    });
  }
  await db.$transaction(async (tx) => {
    const v = await tx.visit.findUniqueOrThrow({ where: { id: r.visitId }, include: { ticket: true } });
    if (v.ticket.status !== 'SEDANG_DIPERIKSA') {
      throw new AppError(409, 'INVALID_TRANSITION', 'Status antrean tidak dapat diubah dari kondisi ini.');
    }
    await tx.medicalRecord.update({ where: { id }, data: { status: 'FINAL', finalizedAt: new Date() } });
    await tx.queueTicket.update({ where: { id: v.queueTicketId }, data: { status: 'SELESAI' } });
  });
  await audit({ userId: s.userId, action: 'FINALIZE_RECORD', entity: 'medical_records', entityId: id, ip });
  return { id, status: 'FINAL' };
}
export async function addAddendum(id, note, s, ip) {
  const r = await ownRecord(id, s, ip);
  if (r.status !== 'FINAL')
    throw new AppError(
      409,
      'RECORD_NOT_FINAL',
      'Addendum hanya untuk rekam yang sudah final. Simpan perubahan pada draft.',
    );
  const a = await db.recordAddendum.create({ data: { medicalRecordId: id, createdBy: s.doctorId, note } });
  await audit({ userId: s.userId, action: 'ADD_ADDENDUM', entity: 'medical_records', entityId: id, ip });
  return { id: a.id };
}
