import { forwardRef, useId } from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
const control = 'block w-full min-h-[44px] rounded-lg border bg-white px-3 py-2 text-slate-900 placeholder:text-slate-500 disabled:bg-slate-100 disabled:text-slate-500';
/** Label di atas input, tanda * wajib, bantuan, dan error terhubung via aria-describedby. */
export function Field({ label, required, hint, error, className, children }) {
    const id = useId();
    const hintId = `${id}-hint`;
    const errId = `${id}-err`;
    const describedBy = [error && errId, hint && hintId].filter(Boolean).join(' ') || undefined;
    return (
        <div className={className}>
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-800">
            {label}
            {required && (
            <span className="ml-0.5 text-danger" aria-hidden>
                {' '}
                *
            </span>
            )}
            {required && <span className="sr-only"> (wajib diisi)</span>}
        </label>
        {children({ id, describedBy, invalid: !!error })}
        {hint && !error && (
            <p id={hintId} className="mt-1 text-xs text-slate-600">
            {hint}
            </p>
        )}
        {error && (
            <p id={errId} role="alert" className="mt-1 flex items-start gap-1 text-xs font-medium text-danger">
            <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden /> {error}
            </p>
        )}
        </div>
    );
}

const border = (invalid) => (invalid ? 'border-danger' : 'border-slate-300');
export const TextField = forwardRef(function TextField(
    { label, required, hint, error, className, ...rest },
    ref,
) {
    return (
        <Field label={label} required={required} hint={hint} error={error} className={className}>
        {({ id, describedBy, invalid }) => (
            <input
            ref={ref}
            id={id}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            required={required}
            className={cn(control, border(invalid))}
            {...rest}
            />
        )}
        </Field>
    );
    });
    export function SelectField({ label, required, hint, error, className, children, ...rest }) {
    return (
        <Field label={label} required={required} hint={hint} error={error} className={className}>
        {({ id, describedBy, invalid }) => (
            <select
            id={id}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            required={required}
            className={cn(control, border(invalid))}
            {...rest}
            >
            {children}
            </select>
        )}
        </Field>
    );
}

export function TextAreaField({ label, required, hint, error, className, ...rest }) {
    return (
        <Field label={label} required={required} hint={hint} error={error} className={className}>
        {({ id, describedBy, invalid }) => (
            <textarea
            id={id}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            required={required}
            rows={3}
            className={cn(control, border(invalid))}
            {...rest}
            />
        )}
        </Field>
    );
}

/** Pilihan besar (mis. jenis kelamin) yang mudah disentuh. */
export function ChoiceField({ label, required, error, value, onChange, options, className }) {
    return (
        <fieldset className={className}>
        <legend className="mb-1.5 block text-sm font-medium text-slate-800">
            {label}
            {required && (
            <span className="ml-0.5 text-danger" aria-hidden>
                {' '}
                *
            </span>
            )}
        </legend>
        <div className="grid grid-cols-2 gap-2" role="radiogroup">
            {options.map((o) => (
            <label
                key={o.value}
                className={cn(
                'flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border px-3 text-sm font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-500',
                value === o.value
                    ? 'border-primary-700 bg-primary-50 text-primary-900'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
                )}
            >
                <input
                type="radio"
                className="sr-only"
                checked={value === o.value}
                onChange={() => onChange(o.value)}
                />
                {o.label}
            </label>
            ))}
        </div>
        {error && (
            <p role="alert" className="mt-1 flex items-center gap-1 text-xs font-medium text-danger">
            <AlertCircle className="h-3.5 w-3.5" aria-hidden /> {error}
            </p>
        )}
        </fieldset>
    );
}

export function FormError({ message }) {
    if (!message) return null;
    return (
        <div
        role="alert"
        className="flex items-start gap-2 rounded-lg border border-red-300 bg-danger-soft p-3 text-sm font-medium text-red-900"
        >
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {message}
        </div>
    );
}
