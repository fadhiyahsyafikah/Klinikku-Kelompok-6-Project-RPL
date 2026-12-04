import { headers } from 'next/headers';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { getSession } from '@/lib/auth';
import { audit } from '@/lib/audit';
import { ROLE_HOME } from '@/lib/constants';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Akses ditolak' };

export default async function ForbiddenPage() {
    const session = await getSession();
    const path = headers().get('x-denied-path');
    if (session && path) {
        await audit({
        userId: session.userId,
        action: 'ACCESS_DENIED',
        entity: 'PAGE',
        detail: path,
        ip: headers().get('x-forwarded-for')?.split(',')[0] ?? null,
        });
    }
    return (
        <div className="flex flex-col items-center py-20 text-center">
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-danger-soft text-danger">
            <ShieldAlert className="h-10 w-10" aria-hidden />
        </div>
        <h1>Akses ditolak (403)</h1>
        <p className="mt-2 max-w-md text-base text-slate-600">
            Anda tidak memiliki akses ke halaman ini. Jika merasa ini keliru, hubungi Admin klinik.
        </p>
        <Link
            href={session ? ROLE_HOME[session.role] : '/login'}
            className="mt-6 inline-flex min-h-[44px] items-center rounded-lg bg-primary-700 px-5 font-medium text-white hover:bg-primary-600"
        >
            Kembali ke Dashboard
        </Link>
        </div>
    );
}
