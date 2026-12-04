import 'server-only';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { audit } from '@/lib/audit';
import { AppError } from '@/lib/api';
import { DUMMY_HASH, signToken } from '@/lib/jwt';
const MAX_ATTEMPTS = () => parseInt(process.env.LOGIN_MAX_ATTEMPTS || '5', 10);
const LOCK_MINUTES = () => parseInt(process.env.LOGIN_LOCK_MINUTES || '15', 10);
export const BCRYPT_COST = () => Math.max(12, parseInt(process.env.BCRYPT_COST || '12', 10)); // FR-AUTH-02: cost >= 12
export async function login(username, password, ip) {
    const uname = username.trim().toLowerCase();
    const user = await db.user.findUnique({
        where: { username: uname },
        include: { role: true, doctor: { select: { id: true, fullName: true, isActive: true } } },
    });
    const now = new Date();
    // Akun terkunci (FR-AUTH-04)
    if (user?.lockedUntil && user.lockedUntil > now) {
        const mins = Math.max(1, Math.ceil((user.lockedUntil.getTime() - now.getTime()) / 60000));
        await audit({ userId: user.id, action: 'LOGIN_LOCKED', entity: 'users', entityId: user.id, ip });
        throw new AppError(429, 'ACCOUNT_LOCKED', `Terlalu banyak percobaan. Coba lagi dalam ${mins} menit.`);
    }
    // Selalu jalankan bcrypt agar waktu respons tidak membocorkan keberadaan username.
    const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    const usable = !!user && user.isActive && (!user.doctor || user.doctor.isActive);
    if (!user || !passwordOk || !usable) {
        if (user) {
        const count = user.failedLoginCount + 1;
        const lock = count >= MAX_ATTEMPTS();
        await db.user.update({
            where: { id: user.id },
            data: lock
            ? { failedLoginCount: 0, lockedUntil: new Date(now.getTime() + LOCK_MINUTES() * 60000) }
            : { failedLoginCount: count },
        });
        }
        await audit({
        userId: user?.id ?? null,
        action: 'LOGIN_FAILED',
        entity: 'users',
        detail: `username=${uname}`.slice(0, 100),
        ip,
        });
        // Pesan generik: tidak membocorkan apakah username ada
        throw new AppError(401, 'INVALID_CREDENTIALS', 'Username atau password salah');
    }
    await db.user.update({
        where: { id: user.id },
        data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: now },
    });
    await audit({ userId: user.id, action: 'LOGIN', entity: 'users', entityId: user.id, ip });
    const payload = {
        userId: user.id,
        username: user.username,
        role: user.role.name,
        name: user.doctor?.fullName ?? user.fullName ?? user.username,
        doctorId: user.doctor?.id ?? null,
    };
    return { token: await signToken(payload), user: payload };
}
export async function hashPassword(pw) {
    return bcrypt.hash(pw, BCRYPT_COST());
}
