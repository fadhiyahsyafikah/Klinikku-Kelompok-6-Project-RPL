import 'server-only';
import { db } from '@/lib/db';
import { audit } from '@/lib/audit';
import { AppError, denyAccess } from '@/lib/api';
import { dateOnlyToStr, toDateOnly } from '@/lib/dates';
import { handledByDoctor } from './patient.service';
import { visitSummary } from './record.service';
export async function listVisits(s, f, page, size) {
    const where = {
        ...(f.patientId ? { patientId: f.patientId } : {}),
        ...(f.q
        ? {
            patient: {
                OR: [
                { fullName: { contains: f.q, mode: 'insensitive' } },
                { medicalRecordNo: { contains: f.q, mode: 'insensitive' } },
                ],
            },
            }
        : {}),
        ticket: {
        ...(f.from || f.to
            ? {
                queueDate: { ...(f.from && { gte: toDateOnly(f.from) }), ...(f.to && { lte: toDateOnly(f.to) }) },
            }
            : {}),
        ...(f.status ? { status: f.status } : {}),
        ...(f.doctorId ? { schedule: { doctorId: f.doctorId } } : {}),
        },
        // FR-RIW-04: dokter hanya melihat riwayat pasien yang ditanganinya
        ...(s.role === 'DOKTER' ? { AND: [{ patient: handledByDoctor(s.doctorId ?? '') }] } : {}),
    };
    const [total, rows] = await Promise.all([
        db.visit.count({ where }),
        db.visit.findMany({
        where,
        include: {
            patient: true,
            record: { select: { status: true, createdBy: true } },
            ticket: { include: { schedule: { include: { doctor: { include: { specialty: true } } } } } },
        },
        orderBy: [{ ticket: { queueDate: 'desc' } }, { createdAt: 'desc' }],
        skip: (page - 1) * size,
        take: size,
        }),
    ]);
    return {
        total,
        page,
        size,
        items: rows.map((v) => ({
        id: v.id,
        date: dateOnlyToStr(v.ticket.queueDate),
        queueNumber: v.ticket.queueNumber,
        status: v.ticket.status,
        patient: { id: v.patient.id, fullName: v.patient.fullName, medicalRecordNo: v.patient.medicalRecordNo },
        doctorName: v.ticket.schedule.doctor.fullName,
        specialty: v.ticket.schedule.doctor.specialty.name,
        chiefComplaint: v.chiefComplaint,
        // Resepsionis hanya data administratif (FR-RIW-03): status rekam disembunyikan
        recordStatus: s.role === 'RESEPSIONIS' ? null : (v.record?.status ?? null),
        ownRecord: s.role === 'DOKTER' && v.ticket.schedule.doctorId === s.doctorId,
        })),
    };
}

export async function getVisit(id, s, ip) {
    const v = await db.visit.findUnique({
        where: { id },
        include: {
        patient: true,
        record: {
            include: {
            diagnosis: true,
            addenda: { orderBy: { createdAt: 'asc' }, include: { doctor: { select: { fullName: true } } } },
            },
        },
        registrar: { select: { username: true, fullName: true } },
        ticket: { include: { schedule: { include: { doctor: { include: { specialty: true } } } } } },
        },
    });
    if (!v) throw new AppError(404, 'NOT_FOUND', 'Kunjungan tidak ditemukan.');
    if (s.role === 'DOKTER') {
        const ok = await db.patient.count({ where: { id: v.patientId, ...handledByDoctor(s.doctorId ?? '') } });
        if (!ok) await denyAccess(s, ip, 'visits', id);
    }
    const own = s.role === 'DOKTER' && v.ticket.schedule.doctorId === s.doctorId;
    const canSeeRecord = s.role === 'ADMIN' || own; // FR-RIW-03, TC-17, TC-05
    const r = v.record;
    if (canSeeRecord && r)
        await audit({ userId: s.userId, action: 'VIEW_RECORD', entity: 'medical_records', entityId: r.id, ip }); // FR-RIW-05
    return {
        visit: visitSummary(v),
        registeredBy: v.registrar.fullName ?? v.registrar.username,
        recordHidden: !canSeeRecord,
        ownVisit: own,
        record:
        canSeeRecord && r
            ? {
                id: r.id,
                status: r.status,
                complaint: r.complaint,
                vitalSigns: r.vitalSigns ?? {},
                diagnosisCode: r.diagnosis?.code ?? null,
                diagnosisName: r.diagnosis?.name ?? null,
                diagnosisSim: r.diagnosisSim,
                treatment: r.treatment,
                prescriptionNote: r.prescriptionNote,
                finalizedAt: r.finalizedAt,
                addenda: r.addenda.map((a) => ({
                id: a.id,
                note: a.note,
                createdAt: a.createdAt,
                doctorName: a.doctor.fullName,
                })),
            }
            : null,
    };
}
