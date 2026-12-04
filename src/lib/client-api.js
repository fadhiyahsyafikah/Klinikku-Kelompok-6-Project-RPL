// Pemanggil API untuk komponen klien. Menangani format respons standar { success, data | error }.
export class ApiError extends Error {
    status;
    code;
    fields;
    extra;
    constructor(status, code, message, fields, extra) {
        super(message);
        this.status = status;
        this.code = code;
        this.fields = fields;
        this.extra = extra;
    }
}
export async function api(url, opts = {}) {
    let res;
    try {
        res = await fetch(url, {
        method: opts.method ?? 'GET',
        headers: opts.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
        cache: 'no-store',
        });
    } catch {
        throw new ApiError(0, 'NETWORK', 'Tidak dapat terhubung ke server. Periksa koneksi Anda lalu coba lagi.');
    }
    let json = null;
    try {
        json = await res.json();
    } catch {
        /* respons non-JSON */
    }
    if (res.status === 401 && typeof window !== 'undefined' && !url.includes('/api/auth/login')) {
        window.location.href = '/login?expired=1';
        throw new ApiError(401, 'UNAUTHENTICATED', 'Sesi Anda berakhir. Silakan masuk kembali.');
    }
    if (!res.ok || !json?.success) {
        const e = json?.error;
        const { code, message, fields, ...extra } = e ?? {};
        throw new ApiError(
        res.status,
        code ?? 'ERROR',
        message ?? 'Terjadi kesalahan. Silakan coba lagi.',
        fields,
        extra,
        );
    }
    return json.data;
}

export const qs = (o) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== null && v !== '') p.set(k, String(v));
    const s = p.toString();
    return s ? `?${s}` : '';
};
