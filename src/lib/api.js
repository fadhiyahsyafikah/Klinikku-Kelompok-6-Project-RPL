import 'server-only';
import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { getSession } from './auth';
import { audit, logError } from './audit';
/** Error bisnis yang aman ditampilkan ke pengguna. */
export class AppError extends Error {
    status;
    code;
    details;
    constructor(status, code, message, details) {
        super(message);
        this.status = status;
        this.code = code;
        this.details = details;
    }
}
export const ok = (data, status = 200) => NextResponse.json({ success: true, data }, { status });
export const fail = (status, code, message, extra) =>
    NextResponse.json({ success: false, error: { code, message, ...extra } }, { status });
export function clientIp(req) {
    return (
        req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown'
    );
}
export async function parseBody(req, schema) {
    let body;
    try {
        body = await req.json();
    } catch {
        throw new AppError(400, 'BAD_REQUEST', 'Format permintaan tidak valid.');
    }
    return schema.parse(body);
}
export function parseQuery(req, schema) {
    const obj = {};
    req.nextUrl.searchParams.forEach((v, k) => {
        if (v !== '') obj[k] = v;
    });
    return schema.parse(obj);
}
function toResponse(e) {
    if (e instanceof AppError) {
        return fail(e.status, e.code, e.message, e.details ? { details: e.details } : undefined);
    }
    if (e instanceof ZodError) {
        const fields = {};
        for (const i of e.issues) {
        const k = i.path.join('.') || '_';
        if (!fields[k]) fields[k] = i.message;
        }
        const first = e.issues[0]?.message ?? 'Data tidak valid.';
        return fail(400, 'VALIDATION_ERROR', first, { fields });
    }
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
        if (e.code === 'P2002') return fail(409, 'DUPLICATE', 'Data sudah ada (duplikat).');
        if (e.code === 'P2025') return fail(404, 'NOT_FOUND', 'Data tidak ditemukan.');
        if (e.code === 'P2023') return fail(400, 'BAD_REQUEST', 'Format ID tidak valid.');
        if (['P1001', 'P1002', 'P1008', 'P1017', 'P2024'].includes(e.code)) {
        logError('db_unavailable', e);
        return fail(503, 'DB_UNAVAILABLE', 'Layanan sementara tidak tersedia. Coba lagi.');
        }
    }
    if (e instanceof Prisma.PrismaClientInitializationError) {
        logError('db_unavailable', e);
        return fail(503, 'DB_UNAVAILABLE', 'Layanan sementara tidak tersedia. Coba lagi.');
    }
    logError('unhandled', e);
    return fail(500, 'INTERNAL', 'Terjadi kesalahan. Tim kami telah mencatatnya.');
}
/**
- Pembungkus Route Handler: autentikasi + otorisasi role (NFR-SEC-03) + penanganan error
- terstandar { success, error: { code, message } } (NFR-REL-04).
- `roles = 'ANY'` berarti semua pengguna yang sudah login.
 */
export function route(roles, fn) {
    return async (req, routeCtx) => {
        try {
        const session = await getSession();
        if (!session) return fail(401, 'UNAUTHENTICATED', 'Sesi Anda berakhir. Silakan masuk kembali.');
        const ip = clientIp(req);
        if (roles !== 'ANY' && !roles.includes(session.role)) {
            await audit({
            userId: session.userId,
            action: 'ACCESS_DENIED',
            entity: 'API',
            detail: `${req.method} ${req.nextUrl.pathname}`,
            ip,
            });
            return fail(403, 'FORBIDDEN', 'Anda tidak memiliki akses ke fitur ini.');
        }
        const params = (await routeCtx?.params) ?? {};
        const data = await fn({ req, session, params, ip });
        if (data instanceof NextResponse) return data;
        return ok(data);
        } catch (e) {
        return toResponse(e);
        }
    };
    }
    /** Untuk endpoint publik (login, health) tanpa sesi. */
    export function publicRoute(fn) {
    return async (req) => {
        try {
        const data = await fn(req);
        if (data instanceof NextResponse) return data;
        return ok(data);
        } catch (e) {
        return toResponse(e);
        }
    };
}
export async function denyAccess(s, ip, entity, entityId) {
    await audit({ userId: s.userId, action: 'ACCESS_DENIED', entity, entityId, ip });
    throw new AppError(403, 'FORBIDDEN', 'Anda tidak memiliki akses ke data ini.');
}
export function pageParams(req, size = 20) {
    const page = Math.max(1, parseInt(req.nextUrl.searchParams.get('page') || '1', 10) || 1);
    return { page, size, skip: (page - 1) * size };
}