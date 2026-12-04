import { NextResponse } from 'next/server';
import { route } from '@/lib/api';
import { audit } from '@/lib/audit';
import { SESSION_COOKIE } from '@/lib/constants';
export const dynamic = 'force-dynamic';
export const POST = route('ANY', async ({ session, ip }) => {
    await audit({ userId: session.userId, action: 'LOGOUT', entity: 'users', entityId: session.userId, ip });
    const res = NextResponse.json({ success: true, data: { ok: true } });
    res.cookies.set(SESSION_COOKIE, '', { path: '/', maxAge: 0 });
    return res;
});
