import 'server-only';
import { cookies } from 'next/headers';
import { SESSION_COOKIE } from './constants';
import { verifyToken } from './jwt';
import { db } from './db';

export const sessionCookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 8 * 60 * 60,
});

/**
 * Ambil sesi dari cookie httpOnly, lalu pastikan akun masih aktif di basis data
 * (akun yang dinonaktifkan langsung kehilangan akses walau token belum kedaluwarsa).
 */
export async function getSession() {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    const payload = await verifyToken(token);
    if (!payload) return null;

    const u = await db.user.findUnique({
        where: { id: payload.userId },
        select: { isActive: true, doctor: { select: { isActive: true } } },
    });

    if (!u || !u.isActive || (u.doctor && !u.doctor.isActive)) return null;
    return payload;
}