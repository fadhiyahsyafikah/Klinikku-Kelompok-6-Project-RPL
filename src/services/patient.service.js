import 'server-only';
import { db } from '@/lib/db';
import { audit } from '@/lib/audit';
import { AppError, denyAccess } from '@/lib/api';
import { ageFromBirth, dateOnlyToStr, toDateOnly } from '@/lib/dates';
import { formatRmNumber, maskNik, parseRmSeq } from '@/lib/utils';
function shape(p, revealNik) {
    return {
        id: p.id,
        medicalRecordNo: p.medicalRecordNo,
        nik: revealNik ? p.nikSim : maskNik(p.nikSim),
        nikMasked: !revealNik,
        fullName: p.fullName,
        birthDate: dateOnlyToStr(p.birthDate),
        age: ageFromBirth(p.birthDate),
        gender: p.gender,
        address: p.address,
        phone: p.phone,
    };
}
/** Filter: dokter hanya melihat pasien yang pernah/sedang ditangani dirinya (FR-RIW-04). */
export const handledByDoctor = (doctorId) => ({
    visits: { some: { ticket: { schedule: { doctorId } } } },
});

export async function searchPatients(s, q, page, size) {
    const term = q?.trim();
    const where = {
        ...(s.role === 'DOKTER' ? handledByDoctor(s.doctorId ?? '') : {}),
        ...(term
        ? {
            OR: [
                { fullName: { contains: term, mode: 'insensitive' } },
                { medicalRecordNo: { contains: term, mode: 'insensitive' } },
                { nikSim: { contains: term } },
            ],
            }
        : {}),
    };
    const [total, rows] = await Promise.all([
        db.patient.count({ where }),
        db.patient.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { fullName: 'asc' }],
        skip: (page - 1) * size,
        take: size,
        }),
    ]);
    // Daftar: NIK selalu dimasking (FR-PAS-06)
    return { items: rows.map((p) => shape(p, false)), total, page, size };
}

export async function getPatient(id, s, ip) {
    const p = await db.patient.findUnique({ where: { id } });
    if (!p) throw new AppError(404, 'NOT_FOUND', 'Pasien tidak ditemukan.');
    if (s.role === 'DOKTER') {
        const handled = await db.patient.count({ where: { id, ...handledByDoctor(s.doctorId ?? '') } });
        if (!handled) await denyAccess(s, ip, 'patients', id);
    }
    // NIK utuh hanya untuk yang berhak (Admin & Resepsionis)
    return shape(p, s.role !== 'DOKTER');
}

async function nextRm(tx) {
    const year = new Date().getFullYear();
    // Kunci advisory agar dua pendaftaran bersamaan tidak membuat No. RM kembar
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('klinikku_rm_no'))`;
    const last = await tx.patient.findFirst({
        where: { medicalRecordNo: { startsWith: `RM-${year}-` } },
        orderBy: { medicalRecordNo: 'desc' },
        select: { medicalRecordNo: true },
    });
    return formatRmNumber(year, parseRmSeq(last?.medicalRecordNo, year) + 1);
}

export async function createPatient(i, s, ip) {
  // FR-PAS-04: tolak NIK ganda, arahkan ke pasien lama
    const dup = await db.patient.findUnique({ where: { nikSim: i.nikSim } });
    if (dup) {
        throw new AppError(
        409,
        'NIK_EXISTS',
        `NIK sudah terdaftar atas nama ${dup.fullName} (${dup.medicalRecordNo}). Gunakan data pasien lama.`,
        {
            id: dup.id,
            medicalRecordNo: dup.medicalRecordNo,
            fullName: dup.fullName,
        },
        );
    }
    const p = await db.$transaction(async (tx) =>
        tx.patient.create({
        data: {
            medicalRecordNo: await nextRm(tx),
            nikSim: i.nikSim,
            fullName: i.fullName,
            birthDate: toDateOnly(i.birthDate),
            gender: i.gender,
            address: i.address,
            phone: i.phone,
        },
        }),
    );
    await audit({
        userId: s.userId,
        action: 'CREATE_PATIENT',
        entity: 'patients',
        entityId: p.id,
        detail: p.medicalRecordNo,
        ip,
    });
    return shape(p, true);
}

export async function updatePatient(id, i, s, ip) {
    const cur = await db.patient.findUnique({ where: { id } });
    if (!cur) throw new AppError(404, 'NOT_FOUND', 'Pasien tidak ditemukan.');
    if (i.nikSim !== cur.nikSim) {
        const dup = await db.patient.findUnique({ where: { nikSim: i.nikSim } });
        if (dup)
        throw new AppError(
            409,
            'NIK_EXISTS',
            `NIK sudah terdaftar atas nama ${dup.fullName} (${dup.medicalRecordNo}).`,
        );
    }
    const p = await db.patient.update({
        where: { id },
        data: {
        nikSim: i.nikSim,
        fullName: i.fullName,
        birthDate: toDateOnly(i.birthDate),
        gender: i.gender,
        address: i.address,
        phone: i.phone,
        },
    });
    await audit({ userId: s.userId, action: 'UPDATE_PATIENT', entity: 'patients', entityId: id, ip });
    return shape(p, true);
}
