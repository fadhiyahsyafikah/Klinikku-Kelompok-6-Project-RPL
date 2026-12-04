import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './button';
export const Spinner = ({ className }) => (
    <Loader2 className={cn('h-5 w-5 animate-spin text-primary-700', className)} aria-label="Memuat" />
);
export const Skeleton = ({ className }) => (
    <div className={cn('animate-pulse rounded-lg bg-slate-200', className)} aria-hidden />
);
export function EmptyState({ title, description, action, icon }) {
    return (
        <div className="flex flex-col items-center px-4 py-12 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-50 text-primary-700">
            {icon ?? <Inbox className="h-8 w-8" aria-hidden />}
        </div>
        <p className="text-lg font-semibold text-slate-900">{title}</p>
        {description && <p className="mt-1 max-w-md text-slate-600">{description}</p>}
        {action && <div className="mt-5">{action}</div>}
        </div>
    );
}
export function ErrorState({ message, onRetry }) {
    return (
        <div role="alert" className="flex flex-col items-center px-4 py-12 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-danger-soft text-danger">
            <AlertTriangle className="h-8 w-8" aria-hidden />
        </div>
        <p className="text-lg font-semibold text-slate-900">Data belum bisa ditampilkan</p>
        <p className="mt-1 max-w-md text-slate-600">
            {message || 'Terjadi gangguan saat memuat data. Silakan coba lagi.'}
        </p>
        {onRetry && (
            <Button className="mt-5" variant="secondary" onClick={onRetry}>
            Coba lagi
            </Button>
        )}
        </div>
    );
}
