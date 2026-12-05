import 'server-only';
import { db } from '@/lib/db';
import { audit } from '@/lib/audit';
import { AppError } from '@/lib/api';
import { hashPassword } from './auth.service';
import { doctorHasActiveQueue } from './user.service';
const shape = (d) => ({
  id: d.id,
  fullName: d.fullName,
  phone: d.phone,
  strNumberSim: d.strNumberSim,
  isActive: d.isActive,
  specialtyId: d.specialty.id,
  specialty: d.specialty.name,
  username: d.user.username,
});
export async function listDoctors(s, f) {
  const rows = await db.doctor.findMany({
    where: {
      // Dokter hanya melihat profil sendiri (RBAC)
      ...(s.role === 'DOKTER' ? { id: s.doctorId ?? '' } : {}),
      // Resepsionis hanya perlu dokter aktif
      ...(s.role === 'RESEPSIONIS' ? { isActive: true } : {}),
      ...(f.q ? { fullName: { contains: f.q, mode: 'insensitive' } } : {}),
      ...(f.specialtyId ? { specialtyId: f.specialtyId } : {}),
      ...(f.status ? { isActive: f.status === 'aktif' } : {}),
    },
    include: { specialty: true, user: { select: { username: true } } },
    orderBy: [{ specialty: { name: 'asc' } }, { fullName: 'asc' }],
  });
  return rows.map(shape);
}
export async function createDoctor(input, s, ip) {
  const [uTaken, strTaken, spec] = await Promise.all([
    db.user.findUnique({ where: { username: input.username } }),
    db.doctor.findUnique({ where: { strNumberSim: input.strNumberSim } }),
    db.specialty.findUnique({ where: { id: input.specialtyId } }),
  ]);
  if (uTaken) throw new AppError(409, 'USERNAME_TAKEN', 'Nama pengguna sudah dipakai. Gunakan nama lain.');
  if (strTaken) throw new AppError(409, 'STR_TAKEN', 'Nomor STR simulasi sudah terdaftar.');
  if (!spec)
    throw new AppError(400, 'VALIDATION_ERROR', 'Poli tidak ditemukan.', {
      fields: { specialtyId: 'Poli tidak ditemukan' },
    });
  const role = await db.role.findUniqueOrThrow({ where: { name: 'DOKTER' } });
  const passwordHash = await hashPassword(input.password);
  // FR-DOK-01 / NFR-REL-02: akun + profil dokter dalam satu transaksi
  const doc = await db.$transaction(async (tx) => {
    const user = await tx.user.create({ data: { username: input.username, roleId: role.id, passwordHash } });
    return tx.doctor.create({
      data: {
        userId: user.id,
        specialtyId: input.specialtyId,
        fullName: input.fullName,
        phone: input.phone,
        strNumberSim: input.strNumberSim,
      },
    });
  });
  await audit({ userId: s.userId, action: 'CREATE_DOCTOR', entity: 'doctors', entityId: doc.id, ip });
  return { id: doc.id };
}
export async function updateDoctor(id, input, s, ip) {
  const doc = await db.doctor.findUnique({ where: { id } });
  if (!doc) throw new AppError(404, 'NOT_FOUND', 'Dokter tidak ditemukan.');
  if (input.strNumberSim && input.strNumberSim !== doc.strNumberSim) {
    const t = await db.doctor.findUnique({ where: { strNumberSim: input.strNumberSim } });
    if (t) throw new AppError(409, 'STR_TAKEN', 'Nomor STR simulasi sudah terdaftar.');
  }
  // FR-DOK-03: tolak penonaktifan bila masih ada antrean aktif
  if (input.isActive === false && doc.isActive && (await doctorHasActiveQueue(id))) {
    throw new AppError(
      409,
      'HAS_ACTIVE_QUEUE',
      `Tidak dapat menonaktifkan ${doc.fullName}: masih ada antrean aktif hari ini.`,
    );
  }
  await db.$transaction(async (tx) => {
    await tx.doctor.update({
      where: { id },
      data: {
        ...(input.fullName !== undefined && { fullName: input.fullName }),
        ...(input.specialtyId !== undefined && { specialtyId: input.specialtyId }),
        ...(input.phone !== undefined && { phone: input.phone }),
        ...(input.strNumberSim !== undefined && { strNumberSim: input.strNumberSim }),
        ...(input.isActive !== undefined && { isActive: input.isActive }),
      },
    });
    if (input.isActive !== undefined) {
      // akun login ikut dinonaktifkan/diaktifkan
      await tx.user.update({ where: { id: doc.userId }, data: { isActive: input.isActive } });
    }
  });
  await audit({
    userId: s.userId,
    action: 'UPDATE_DOCTOR',
    entity: 'doctors',
    entityId: id,
    detail: input.isActive !== undefined ? `aktif=${input.isActive}` : undefined,
    ip,
  });
  return { id };
}
export async function listSpecialties() {
  const rows = await db.specialty.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { doctors: true } } },
  });
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    doctorCount: r._count.doctors,
  }));
}
export async function createSpecialty(input, s, ip) {
  const t = await db.specialty.findUnique({ where: { name: input.name } });
  if (t) throw new AppError(409, 'DUPLICATE', 'Nama poli sudah ada.');
  const sp = await db.specialty.create({ data: input });
  await audit({
    userId: s.userId,
    action: 'UPDATE_DOCTOR',
    entity: 'specialties',
    entityId: String(sp.id),
    detail: 'tambah poli',
    ip,
  });
  return { id: sp.id };
}
