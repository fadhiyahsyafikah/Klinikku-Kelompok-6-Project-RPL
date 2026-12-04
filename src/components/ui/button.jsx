import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
const variants = {
    primary: 'bg-primary-700 text-white hover:bg-primary-600 active:bg-primary-800',
    secondary: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
    ghost: 'text-slate-600 hover:bg-slate-100',
    destructive: 'bg-red-700 text-white hover:bg-red-800',
};
const sizes = {
    sm: 'min-h-[40px] px-3 text-sm',
    md: 'min-h-[44px] px-4 text-sm', // target sentuh >= 44px
    lg: 'min-h-[48px] px-6 text-base font-semibold',
};
export const Button = forwardRef(function Button(
    {
        variant = 'primary',
        size = 'md',
        loading,
        icon,
        className,
        children,
        disabled,
        type = 'button',
        ...rest
    },
    ref,
    ) {
    return (
        <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={cn(
            'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors',
            'disabled:cursor-not-allowed disabled:opacity-50',
            variants[variant],
            sizes[size],
            className,
        )}
        {...rest}
        >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icon}
        {children}
        </button>
    );
    });
    /** Tombol ikon (wajib aria-label). */
    export function IconButton({ label, className, children, ...rest }) {
    return (
        <button
        type="button"
        aria-label={label}
        title={label}
        className={cn(
            'inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-50',
            className,
        )}
        {...rest}
        >
        {children}
        </button>
    );
}
