import {
    CalendarClock,
    FileText,
    History,
    LayoutDashboard,
    ListOrdered,
    Stethoscope,
    UserPlus,
    Users,
} from 'lucide-react';

export const NAV = {
    ADMIN: [
        { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/admin/users', label: 'Pengguna', icon: Users },
        { href: '/admin/doctors', label: 'Dokter & Poli', icon: Stethoscope },
        { href: '/admin/schedules', label: 'Jadwal Pelayanan', icon: CalendarClock },
        { href: '/admin/patients', label: 'Pasien', icon: UserPlus, hint: 'Lihat' },
        { href: '/admin/queues', label: 'Antrean', icon: ListOrdered, hint: 'Lihat' },
        { href: '/visits', label: 'Riwayat Kunjungan', icon: History },
    ],
    RESEPSIONIS: [
        { href: '/resepsionis/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/resepsionis/patients', label: 'Pasien', icon: UserPlus },
        { href: '/resepsionis/queues', label: 'Antrean', icon: ListOrdered },
        { href: '/resepsionis/schedules', label: 'Jadwal Pelayanan', icon: CalendarClock, hint: 'Lihat' },
        { href: '/visits', label: 'Riwayat Kunjungan', icon: History },
    ],
    DOKTER: [
        { href: '/dokter/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/dokter/queue', label: 'Antrean Saya', icon: ListOrdered },
        { href: '/dokter/schedules', label: 'Jadwal Saya', icon: CalendarClock },
        { href: '/visits', label: 'Riwayat Pasien', icon: History },
    ],
};
export { FileText };