import 'server-only';
import { db } from './db';
/**
 * Catat aktivitas sensitif (NFR-PRV-04, BR-10).
 * Tidak pernah melempar error agar tidak mengganggu alur utama.
 * Jangan memasukkan isi data medis ke `detail` (NFR-PRV-03).
 */
export async function audit(a) {
    try {
        await db.auditLog.create({
        data: {
            userId: a.userId ?? null,
            action: a.action,
            entity: a.entity ?? null,
            entityId: a.entityId ?? null,
            detail: a.detail ? a.detail.slice(0, 255) : null,
            ipAddress: a.ip ?? null,
        },
        });
    } catch (e) {
        logError('audit_failed', e);
    }
}
/** Log terstruktur ke server (detail teknis tidak pernah dikirim ke klien). */
export function logError(event, err, extra) {
    const e = err;
    console.error(
        JSON.stringify({
        level: 'error',
        event,
        message: e?.message,
        name: e?.name,
        ...extra,
        ts: new Date().toISOString(),
        }),
    );
}
