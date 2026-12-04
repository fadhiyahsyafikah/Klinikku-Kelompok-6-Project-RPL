import {
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    Megaphone,
    SkipForward,
    Stethoscope,
    XCircle,
} from 'lucide-react';

import { QUEUE_STATUS_LABEL, ROLE_LABEL } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { Button } from './button';
import { EmptyState, ErrorState, Skeleton } from './feedback';
export const Card = ({ className, ...p }) => <div className={cn('card', className)} {...p} />;
/** Badge status antrean: warna + ikon + teks (tidak hanya warna). */
const STATUS = {
    MENUNGGU: { cls: 'bg-[#DBEAFE] text-[#1D4ED8]', icon: Clock },
    DIPANGGIL: { cls: 'bg-[#FEF3C7] text-[#B45309]', icon: Megaphone },
    SEDANG_DIPERIKSA: { cls: 'bg-[#FDE68A] text-[#92400E]', icon: Stethoscope },
    SELESAI: { cls: 'bg-[#DCFCE7] text-[#15803D]', icon: CheckCircle2 },
    DILEWATI: { cls: 'bg-[#E5E7EB] text-[#475569]', icon: SkipForward },
    DIBATALKAN: { cls: 'bg-[#FEE2E2] text-[#B91C1C]', icon: XCircle },
};
export function StatusBadge({ status, className }) {
    const s = STATUS[status];
    const Icon = s.icon;
    return (
        <span
        className={cn(
            'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium',
            s.cls,
            className,
        )}
        >
        <Icon className="h-3.5 w-3.5" aria-hidden /> {QUEUE_STATUS_LABEL[status]}
        </span>
    );
}
const tones = {
    neutral: 'bg-slate-100 text-slate-700',
    success: 'bg-success-soft text-success',
    danger: 'bg-danger-soft text-danger',
    info: 'bg-info-soft text-info',
    warning: 'bg-warning-soft text-warning',
    primary: 'bg-primary-100 text-primary-900',
};

export const Badge = ({ tone = 'neutral', children, className }) => (
    <span
        className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium',
        tones[tone],
        className,
        )}
    >
        {children}
    </span>
);

export const RoleBadge = ({ role }) => <Badge tone="primary">{ROLE_LABEL[role]}</Badge>;
export const ActiveBadge = ({ active }) =>
    active ? (
        <Badge tone="success">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Aktif
        </Badge>
    ) : (
        <Badge tone="neutral">
        <XCircle className="h-3.5 w-3.5" aria-hidden /> Nonaktif
        </Badge>
);

export function PageHeader({ title, description, actions }) {
    return (
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
            <h1>{title}</h1>
            {description && <p className="mt-1 max-w-2xl text-base text-slate-600">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
    );
}
/**
 * Tabel data: loading (skeleton), kosong, dan error + Coba lagi.
 * Pada ponsel berubah menjadi kartu bertumpuk agar tidak perlu menggeser ke samping.
 */
export function DataTable({ columns, rows, rowKey, loading, error, onRetry, empty, onRowClick }) {
    if (error) return <ErrorState message={error} onRetry={onRetry} />;
    if (loading)
        return (
        <div className="space-y-2 p-2">
            {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-12" />
            ))}
        </div>
        );
    if (!rows?.length) return <EmptyState {...empty} />;
    return (
        <>
        <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
            <thead>
                <tr className="bg-primary-50 text-slate-800">
                {columns.map((c) => (
                    <th
                    key={c.header}
                    scope="col"
                    className={cn('px-4 py-3 font-semibold first:rounded-l-lg last:rounded-r-lg', c.className)}
                    >
                    {c.header}
                    </th>
                ))}
                </tr>
            </thead>
            <tbody>
                {rows.map((r) => (
                <tr
                    key={rowKey(r)}
                    onClick={onRowClick ? () => onRowClick(r) : undefined}
                    className={cn(
                    'border-b border-slate-100 last:border-0 hover:bg-primary-50/60',
                    onRowClick && 'cursor-pointer',
                    )}
                >
                    {columns.map((c) => (
                    <td key={c.header} className={cn('min-h-[48px] px-4 py-3 align-middle', c.className)}>
                        {c.cell(r)}
                    </td>
                    ))}
                </tr>
                ))}
            </tbody>
            </table>
        </div>
        <ul className="space-y-3 md:hidden">
            {rows.map((r) => (
            <li
                key={rowKey(r)}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
                className={cn(
                'rounded-xl border border-slate-200 bg-white p-4',
                onRowClick && 'cursor-pointer active:bg-primary-50',
                )}
            >
                {columns
                .filter((c) => !c.hideOnMobile)
                .map((c) => (
                    <div
                    key={c.header}
                    className={cn(
                        'flex items-start justify-between gap-3 py-1',
                        c.primary && 'pb-2 text-base font-semibold text-slate-900',
                    )}
                    >
                    {!c.primary && (
                        <span className="text-xs font-medium text-slate-600">{c.mobileLabel ?? c.header}</span>
                    )}
                    <span className={cn(!c.primary && 'text-right')}>{c.cell(r)}</span>
                    </div>
                ))}
            </li>
            ))}
        </ul>
        </>
    );
}

export function Pagination({ page, size, total, onPage }) {
    const pages = Math.max(1, Math.ceil(total / size));
    if (total <= size)
        return total ? <p className="mt-4 text-sm text-slate-600">Menampilkan {total} data</p> : null;
    const from = (page - 1) * size + 1,
        to = Math.min(total, page * size);
    return (
        <nav
        aria-label="Halaman data"
        className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row"
        >
        <p className="text-sm text-slate-600">
            Menampilkan {from}–{to} dari {total} data
        </p>
        <div className="flex items-center gap-2">
            <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
            icon={<ChevronLeft className="h-4 w-4" aria-hidden />}
            >
            Sebelumnya
            </Button>
            <span className="px-2 text-sm font-medium">
            Hal. {page} / {pages}
            </span>
            <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
            Berikutnya
            <ChevronRight className="h-4 w-4" aria-hidden />
            </Button>
        </div>
        </nav>
    );
}
