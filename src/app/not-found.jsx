import Link from 'next/link';
import { SearchX } from 'lucide-react';
export default function NotFound() {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-primary-50 text-primary-700">
            <SearchX className="h-10 w-10" aria-hidden />
        </div>
        <h1>Halaman tidak ditemukan (404)</h1>
        <p className="mt-2 max-w-md text-base text-slate-600">
            Alamat yang Anda buka tidak tersedia atau sudah dipindahkan.
        </p>
        <Link
            href="/"
            className="mt-6 inline-flex min-h-[44px] items-center rounded-lg bg-primary-700 px-5 font-medium text-white hover:bg-primary-600"
        >
            Kembali ke Beranda
        </Link>
        </div>
    );
}
