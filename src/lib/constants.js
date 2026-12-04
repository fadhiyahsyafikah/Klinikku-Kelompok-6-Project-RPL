// Konstanta bersama (aman dipakai di klien, server, dan middleware edge).
export const ROLES = ['ADMIN', 'RESEPSIONIS', 'DOKTER'];
export const ROLE_LABEL = {
    ADMIN: 'Admin',
    RESEPSIONIS: 'Resepsionis',
    DOKTER: 'Dokter',
};
export const ROLE_HOME = {
    ADMIN: '/admin/dashboard',
    RESEPSIONIS: '/resepsionis/dashboard',
    DOKTER: '/dokter/dashboard',
};
/** Awalan rute -> role yang berhak (dipakai middleware). */
export const ROUTE_ROLE = {
    '/admin': 'ADMIN',
    '/resepsionis': 'RESEPSIONIS',
    '/dokter': 'DOKTER',
};
export function roleForPath(pathname) {
    for (const [prefix, role] of Object.entries(ROUTE_ROLE)) {
        if (pathname === prefix || pathname.startsWith(prefix + '/')) return role;
    }
    return null;
}
export const SESSION_COOKIE = 'klinikku_session';
export const PAGE_SIZE = 20;
export const QUEUE_STATUS_LABEL = {
    MENUNGGU: 'Menunggu',
    DIPANGGIL: 'Dipanggil',
    SEDANG_DIPERIKSA: 'Sedang diperiksa',
    SELESAI: 'Selesai',
    DILEWATI: 'Dilewati',
    DIBATALKAN: 'Dibatalkan',
};
/** Status yang dianggap "aktif" (belum selesai/batal). */
export const ACTIVE_STATUSES = ['MENUNGGU', 'DIPANGGIL', 'SEDANG_DIPERIKSA', 'DILEWATI'];
export const MAX_SKIPPED = 3;
export const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
/** Urutan tampilan: Senin - Minggu */
export const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
export const AUDIT_ACTIONS = [
    'LOGIN',
    'LOGIN_FAILED',
    'LOGIN_LOCKED',
    'LOGOUT',
    'ACCESS_DENIED',
    'VIEW_RECORD',
    'CREATE_USER',
    'UPDATE_USER',
    'CREATE_DOCTOR',
    'UPDATE_DOCTOR',
    'CREATE_SCHEDULE',
    'UPDATE_SCHEDULE',
    'CREATE_PATIENT',
    'UPDATE_PATIENT',
    'CREATE_QUEUE',
    'CALL_QUEUE',
    'QUEUE_STATUS',
    'CREATE_RECORD',
    'UPDATE_RECORD',
    'FINALIZE_RECORD',
    'ADD_ADDENDUM',
];
