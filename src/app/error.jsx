'use client';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
// Error boundary React (NFR-REL-04). Detail teknis tidak ditampilkan.
export default function GlobalError({ reset }) {
    return (
        <div role="alert" className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-danger-soft text-danger">
            <AlertTriangle className="h-10 w-10" aria-hidden />
        </div>
        <h1>Terjadi kesalahan</h1>
        <p className="mt-2 max-w-md text-base text-slate-600">
            Terjadi kesalahan. Tim kami telah mencatatnya. Silakan coba lagi.
        </p>
        <Button className="mt-6" size="lg" onClick={reset}>
            Coba lagi
        </Button>
        </div>
    );
}
