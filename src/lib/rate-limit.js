// Pembatas laju sederhana di memori (NFR-SEC-02). Cukup untuk klinik tunggal/satu proses.
const buckets = new Map();
export function rateLimit(key, limit, windowMs) {
    const now = Date.now();
    const b = buckets.get(key);
    if (!b || b.resetAt <= now) {
        buckets.set(key, { count: 1, resetAt: now + windowMs });
        if (buckets.size > 5000) for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
        return { ok: true, retryAfterSec: 0 };
    }
    b.count++;
    return { ok: b.count <= limit, retryAfterSec: Math.ceil((b.resetAt - now) / 1000) };
}
