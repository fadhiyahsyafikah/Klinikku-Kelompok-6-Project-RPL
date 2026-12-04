import { NextResponse } from 'next/server';
import { AppError, clientIp, parseBody, publicRoute } from '@/lib/api';
import { loginSchema } from '@/lib/validators';
import { rateLimit } from '@/lib/rate-limit';
import { sessionCookieOptions } from '@/lib/auth';
import { SESSION_COOKIE, ROLE_HOME } from '@/lib/constants';
import { login } from '@/services/auth.service';
export const dynamic = 'force-dynamic';
export const POST = publicRoute(async (req) => {
    const ip = clientIp(req);
    // NFR-SEC-02: rate limiting pada endpoint login (per IP)
    const rl = rateLimit(`login:${ip}`, 20, 60_000);
    if (!rl.ok)
        throw new AppError(
        429,
        'RATE_LIMITED',
        `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(rl.retryAfterSec / 60)} menit.`,
        );
    const { username, password } = await parseBody(req, loginSchema);
    const { token, user } = await login(username, password, ip);
    const res = NextResponse.json({ success: true, data: { user, redirectTo: ROLE_HOME[user.role] } });
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    return res;
});
