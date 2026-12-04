import 'server-only';
import { db } from '@/lib/db';
export async function searchDiagnoses(q) {
    const term = q?.trim();
    return db.diagnosis.findMany({
        where: term
        ? {
            OR: [
                { name: { contains: term, mode: 'insensitive' } },
                { code: { contains: term, mode: 'insensitive' } },
            ],
            }
        : {},
        orderBy: { name: 'asc' },
        take: 25,
        select: { id: true, code: true, name: true },
    });
}

export async function medicinesForDiagnosis(id) {
    const rows = await db.diagnosisMedicine.findMany({
        where: { diagnosisId: id },
        include: { medicine: true },
        orderBy: { medicineId: 'asc' },
    });
    return rows.map((r) => ({
        id: r.medicine.id,
        name: r.medicine.name,
        form: r.medicine.form,
        category: r.medicine.category,
        usualDose: r.medicine.usualDose,
    }));
}

export async function searchMedicines(q) {
    const term = q?.trim();
    return db.medicine.findMany({
        where: term
        ? {
            OR: [
                { name: { contains: term, mode: 'insensitive' } },
                { category: { contains: term, mode: 'insensitive' } },
            ],
            }
        : {},
        orderBy: { name: 'asc' },
        take: 25,
        select: { id: true, name: true, form: true, category: true, usualDose: true },
    });
}
