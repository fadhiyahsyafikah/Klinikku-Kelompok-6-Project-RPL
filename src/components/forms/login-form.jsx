'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Eye, EyeOff, HeartPulse, LogIn, ShieldCheck, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormError, TextField } from '@/components/ui/form';
import { api, ApiError } from '@/lib/client-api';
import { loginSchema, validate } from '@/lib/validators';
const APP = process.env.NEXT_PUBLIC_APP_NAME || 'KlinikKu';
const DEMO = process.env.NEXT_PUBLIC_DEMO_HINT === 'true';
const DEMO_PW = process.env.NEXT_PUBLIC_DEMO_PASSWORD || '';
const DEMO_USERS = [
    ['admin.demo', 'Admin'],
    ['resepsionis.demo', 'Resepsionis'],
    ['dokter.umum.demo', 'Dokter Umum'],
    ['dokter.anak.demo', 'Dokter Anak'],
];
export function LoginForm() {
    const router = useRouter();
    const sp = useSearchParams();
    const [v, setV] = useState({ username: '', password: '' });
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState(null);
    const [show, setShow] = useState(false);
    const [loading, setLoading] = useState(false);
    const expired = sp.get('expired') === '1';
    async function submit(e) {
        e.preventDefault();
        setFormError(null);
        const r = validate(loginSchema, v);
        setErrors(r.errors);
        if (!r.data) return;
        setLoading(true);
        try {
        const res = await api('/api/auth/login', { method: 'POST', body: r.data });
        const next = sp.get('next');
        router.replace(next && next.startsWith('/') && !next.startsWith('//') ? next : res.redirectTo);
        router.refresh();
        } catch (err) {
        setFormError(err instanceof ApiError ? err.message : 'Terjadi kesalahan. Silakan coba lagi.');
        setLoading(false);
        }
    }
    return (
        <div className="grid min-h-screen lg:grid-cols-2">
        <div className="hidden flex-col justify-between bg-gradient-to-br from-primary-800 to-primary-600 p-12 text-white lg:flex">
            <div className="flex items-center gap-3 text-2xl font-bold">
            <HeartPulse className="h-9 w-9" aria-hidden /> {APP}
            </div>
            <div>
            <h2 className="!text-4xl !font-bold leading-tight !text-white">
                Pelayanan klinik yang tertata, tenang, dan mudah.
            </h2>
            <p className="mt-4 max-w-md text-lg text-primary-100">
                Pendaftaran pasien, antrean, dan catatan pelayanan dalam satu tempat.
            </p>
            </div>
            <p className="flex items-center gap-2 text-sm text-primary-100">
            <ShieldCheck className="h-4 w-4" aria-hidden /> Data pada aplikasi ini adalah data simulasi.
            </p>
        </div>

        <div className="flex items-center justify-center p-5 sm:p-10">
            <div className="w-full max-w-md">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-700 text-white">
                <HeartPulse className="h-6 w-6" aria-hidden />
                </span>
                <span className="text-2xl font-bold text-primary-900">{APP}</span>
            </div>
            <h1>Selamat datang</h1>
            <p className="mb-6 mt-1 text-base text-slate-600">Masuk dengan akun yang diberikan Admin klinik.</p>

            {expired && !formError && (
                <div
                role="status"
                className="mb-4 flex items-start gap-2 rounded-lg border border-blue-300 bg-info-soft p-3 text-sm font-medium text-blue-900"
                >
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> Sesi Anda berakhir. Silakan masuk
                kembali.
                </div>
            )}
            <form onSubmit={submit} noValidate className="space-y-4">
                <FormError message={formError} />
                <TextField
                label="Nama pengguna"
                required
                autoComplete="username"
                autoCapitalize="none"
                autoFocus
                value={v.username}
                onChange={(e) => setV({ ...v, username: e.target.value })}
                error={errors.username}
                placeholder="contoh: resepsionis.demo"
                />
                <div className="relative">
                <TextField
                    label="Kata sandi"
                    required
                    type={show ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={v.password}
                    onChange={(e) => setV({ ...v, password: e.target.value })}
                    error={errors.password}
                    className="[&_input]:pr-12"
                />
                <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="absolute right-1 top-[30px] flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                >
                    {show ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
                </button>
                </div>
                <Button
                type="submit"
                size="lg"
                className="w-full"
                loading={loading}
                icon={<LogIn className="h-5 w-5" aria-hidden />}
                >
                Masuk
                </Button>
            </form>

            {DEMO && (
                <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-4">
                <p className="text-sm font-semibold text-slate-800">Akun demo (klik untuk mengisi otomatis)</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                    {DEMO_USERS.map(([u, label]) => (
                    <button
                        key={u}
                        type="button"
                        onClick={() => {
                        setV({ username: u, password: DEMO_PW });
                        setErrors({});
                        }}
                        className="min-h-[44px] rounded-lg border border-slate-300 px-3 text-left text-sm hover:bg-primary-50"
                    >
                        <span className="block font-medium text-slate-900">{label}</span>
                        <span className="block font-mono text-xs text-slate-600">{u}</span>
                    </button>
                    ))}
                </div>
                </div>
            )}
            </div>
        </div>
        </div>
    );
}
