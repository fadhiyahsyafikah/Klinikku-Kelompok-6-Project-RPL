'use client';
import * as D from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './button';
/** Dialog aksesibel (fokus terperangkap, tutup dengan Esc). Lebar maks 480–640 px. */
export function Modal({ open, onOpenChange, title, description, size = 'md', children, footer }) {
    const w = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-2xl', xl: 'max-w-4xl' }[size];
    return (
        <D.Root open={open} onOpenChange={onOpenChange}>
        <D.Portal>
            <D.Overlay className="no-print fixed inset-0 z-50 bg-slate-900/50" />
            <D.Content
            className={cn(
                'fixed left-1/2 top-1/2 z-50 flex max-h-[92vh] w-[calc(100vw-1.5rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl bg-white shadow-xl',
                w,
            )}
            >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
                <div>
                <D.Title className="text-lg font-semibold text-slate-900">{title}</D.Title>
                {description ? (
                    <D.Description className="mt-0.5 text-sm text-slate-600">{description}</D.Description>
                ) : (
                    <D.Description className="sr-only">{title}</D.Description>
                )}
                </div>
                <D.Close
                aria-label="Tutup"
                className="no-print -mr-2 flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                >
                <X className="h-5 w-5" aria-hidden />
                </D.Close>
            </div>
            <div className="overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
            {footer && (
                <div className="no-print flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                {footer}
                </div>
            )}
            </D.Content>
        </D.Portal>
        </D.Root>
    );
}

/** Konfirmasi aksi destruktif: sebutkan objek dan akibatnya. */
export function ConfirmDialog({
    open,
    onOpenChange,
    title,
    message,
    confirmLabel,
    destructive,
    loading,
    onConfirm,
}) {
    return (
        <Modal
        open={open}
        onOpenChange={onOpenChange}
        title={title}
        size="sm"
        footer={
            <>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
                Batal
            </Button>
            <Button variant={destructive ? 'destructive' : 'primary'} loading={loading} onClick={onConfirm}>
                {confirmLabel}
            </Button>
            </>
        }
    >
        <p className="text-base text-slate-700">{message}</p>
        </Modal>
    );
}
