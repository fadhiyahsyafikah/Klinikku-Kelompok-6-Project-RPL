'use client';
import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
const Ctx = createContext({ push: () => {} });
export const useToast = () => {
    const { push } = useContext(Ctx);
    return {
        success: (title, description) => push({ kind: 'success', title, description }),
        error: (title, description) => push({ kind: 'error', title, description }),
        info: (title, description) => push({ kind: 'info', title, description }),
    };
};
const styles = {
    success: {
        box: 'border-green-300 bg-success-soft text-green-900',
        icon: <CheckCircle2 className="h-5 w-5 text-success" aria-hidden />,
    },
    error: {
        box: 'border-red-300 bg-danger-soft text-red-900',
        icon: <XCircle className="h-5 w-5 text-danger" aria-hidden />,
    },
    info: {
        box: 'border-blue-300 bg-info-soft text-blue-900',
        icon: <Info className="h-5 w-5 text-info" aria-hidden />,
    },
};
export function ToastProvider({ children }) {
    const [items, setItems] = useState([]);
    const dismiss = (id) => setItems((l) => l.filter((t) => t.id !== id));
    const push = useCallback((t) => {
        const id = Date.now() + Math.random();
        setItems((l) => [...l.slice(-3), { ...t, id }]);
        setTimeout(() => dismiss(id), t.kind === 'error' ? 8000 : 5000); // PRD: 5 dtk, error 8 dtk
    }, []);
    return (
        <Ctx.Provider value={{ push }}>
        {children}
        <div
            className="no-print pointer-events-none fixed inset-x-3 top-3 z-[90] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-4"
            aria-live="polite"
            role="status"
        >
            {items.map((t) => (
            <div
                key={t.id}
                className={cn(
                'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border p-4 shadow-lg',
                styles[t.kind].box,
                )}
            >
                <span className="mt-0.5">{styles[t.kind].icon}</span>
                <div className="min-w-0 flex-1">
                <p className="font-semibold">{t.title}</p>
                {t.description && <p className="mt-0.5 text-sm">{t.description}</p>}
                </div>
                <button
                onClick={() => dismiss(t.id)}
                aria-label="Tutup pemberitahuan"
                className="-m-1 rounded p-1 hover:bg-black/5"
                >
                <X className="h-4 w-4" aria-hidden />
                </button>
            </div>
            ))}
        </div>
        </Ctx.Provider>
    );
}
