import 'server-only';
import { db } from '@/lib/db';
import { audit } from '@/lib/audit';
import { AppError } from '@/lib/api';
import { hashPassword } from './auth.service';
import { ACTIVE_STATUSES } from '@/lib/constants';
import { toDateOnly, todayStr } from '@/lib/dates';
export async function listUsers(q, role) {
    const users = await db.user.findMany({
        where: {
        ...(q
            ? {
                OR: [
                { username: { contains: q, mode: 'insensitive' } },
                { fullName: { contains: q, mode: 'insensitive' } },
                ],
            }
            : {}),
        ...(role ? { role: { name: role } } : {}),
        },
        include: { role: true, doctor: { select: { fullName: true } } },
        orderBy: [{ roleId: 'asc' }, { username: 'asc' }],
    });
    return users.map((u) => ({
        id: u.id,
        username: u.username,
        fullName: u.doctor?.fullName ?? u.fullName ?? u.username,
        role: u.role.name,
        isActive: u.isActive,
        lockedUntil: u.lockedUntil,
        lastLoginAt: u.lastLoginAt,
        createdAt: u.createdAt,
    }));
}
export async function createUser(input, s, ip) {
    const exists = await db.user.findUnique({ where: { username: input.username } });
    if (exists) throw new AppError(409, 'USERNAME_TAKEN', 'Nama pengguna sudah dipakai. Gunakan nama lain.');
    const role = await db.role.findUniqueOrThrow({ where: { name: input.role } });
    const u = await db.user.create({
        data: {
        username: input.username,
        fullName: input.fullName,
        roleId: role.id,
        passwordHash: await hashPassword(input.password),
        },
    });
    await audit({
        userId: s.userId,
        action: 'CREATE_USER',
        entity: 'users',
        entityId: u.id,
        detail: `role=${input.role}`,
        ip,
    });
    return { id: u.id };
}
export async function updateUser(id, input, s, ip) {
    const u = await db.user.findUnique({
        where: { id },
        include: { role: true, doctor: { select: { id: true } } },
    });
    if (!u) throw new AppError(404, 'NOT_FOUND', 'Akun tidak ditemukan.');
    const data = {};
    if (input.fullName !== undefined && !u.doctor) data.fullName = input.fullName;
    if (input.isActive !== undefined && input.isActive !== u.isActive) {
        if (u.id === s.userId)
        throw new AppError(409, 'SELF_DEACTIVATE', 'Anda tidak dapat menonaktifkan akun Anda sendiri.');
        if (u.doctor) {
        throw new AppError(
            409,
            'USE_DOCTOR_PAGE',
            'Akun dokter dinonaktifkan lewat menu Dokter & Spesialisasi.',
        );
        }
        data.isActive = input.isActive;
        if (input.isActive) Object.assign(data, { failedLoginCount: 0, lockedUntil: null });
    }
    if (input.newPassword) {
        data.passwordHash = await hashPassword(input.newPassword);
        Object.assign(data, { failedLoginCount: 0, lockedUntil: null });
    }
    await db.user.update({ where: { id }, data });
    await audit({
        userId: s.userId,
        action: 'UPDATE_USER',
        entity: 'users',
        entityId: id,
        detail: [
        input.newPassword ? 'reset_password' : '',
        input.isActive !== undefined ? `aktif=${input.isActive}` : '',
        ]
        .filter(Boolean)
        .join(','),
        ip,
    });
    return { id };
}
/** Helper dipakai service dokter: apakah dokter punya antrean aktif hari ini/mendatang. */
export async function doctorHasActiveQueue(doctorId) {
    const n = await db.queueTicket.count({
        where: {
        schedule: { doctorId },
        queueDate: { gte: toDateOnly(todayStr()) },
        status: { in: ACTIVE_STATUSES },
        },
    });
    return n > 0;
}
