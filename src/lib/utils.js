import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
export function cn(...inputs) {
    return twMerge(clsx(inputs));
}
/** 7371000000000001 -> 7371********0001 (FR-PAS-06, NFR-PRV-03) */
export function maskNik(nik) {
    if (!nik || nik.length < 9) return nik;
    return nik.slice(0, 4) + '*'.repeat(nik.length - 8) + nik.slice(-4);
}
/** Nomor RM berikutnya: RM-YYYY-NNNNN (FR-PAS-02). */
export function formatRmNumber(year, seq) {
    return `RM-${year}-${String(seq).padStart(5, '0')}`;
}
export function parseRmSeq(rm, year) {
    if (!rm) return 0;
    const m = /^RM-(\d{4})-(\d{5})$/.exec(rm);
    return m && Number(m[1]) === year ? Number(m[2]) : 0;
}
export function initials(name) {
    return name
        .replace(/^(dr|drg)\.?\s+/i, '')
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? '')
        .join('');
}
export function pluralKuota(n) {
    return n <= 0 ? 'Penuh' : `Sisa ${n}`;
}
