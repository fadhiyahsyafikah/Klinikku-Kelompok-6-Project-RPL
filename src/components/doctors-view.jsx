'use client';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Power, Tags } from 'lucide-react';
import { api, ApiError, qs } from '@/lib/client-api';
import { ActiveBadge, Card, DataTable, PageHeader } from '@/components/ui/data';
import { Button, IconButton } from '@/components/ui/button';
import { ConfirmDialog, Modal } from '@/components/ui/dialog';
import { FormError, SelectField, TextAreaField, TextField } from '@/components/ui/form';
import { useToast } from '@/components/ui/toast';
import { doctorCreateSchema, specialtySchema, validate } from '@/lib/validators';
function DoctorForm({ open, onClose, item, specs }) {
    const qc = useQueryClient();
    const toast = useToast();
    const blank = { username: '', password: '', fullName: '', specialtyId: '', phone: '', strNumberSim: '' };
    const [v, setV] = useState(blank);
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState(null);
    const [saving, setSaving] = useState(false);
    useEffect(() => {
        if (!open) return;
        setErrors({});
        setFormError(null);
        setV(
        item
            ? {
                ...blank,
                fullName: item.fullName,
                specialtyId: String(item.specialtyId),
                phone: item.phone ?? '',
                strNumberSim: item.strNumberSim,
                username: item.username,
            }
            : blank,
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, item]);
    const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
    async function save() {
        setFormError(null);
        let body = v;
        if (!item) {
        const r = validate(doctorCreateSchema, v);
        setErrors(r.errors);
        if (!r.data) return;
        body = r.data;
        } else {
        if (!v.fullName.trim()) return setErrors({ fullName: 'Wajib diisi' });
        body = {
            fullName: v.fullName,
            specialtyId: Number(v.specialtyId),
            phone: v.phone || null,
            strNumberSim: v.strNumberSim,
        };
        }
        setSaving(true);
        try {
        await api(item ? `/api/doctors/${item.id}` : '/api/doctors', { method: item ? 'PATCH' : 'POST', body });
        toast.success(item ? 'Profil dokter diperbarui' : 'Dokter dan akun login berhasil dibuat', v.fullName);
        qc.invalidateQueries({ queryKey: ['doctors'] });
        qc.invalidateQueries({ queryKey: ['specialties'] });
        onClose();
        } catch (e) {
        if (e instanceof ApiError) {
            setErrors(e.fields ?? {});
            setFormError(e.message);
        }
        } finally {
        setSaving(false);
        }
    }
    return (
        <Modal
        open={open}
        onOpenChange={(o) => !o && onClose()}
        size="lg"
        title={item ? 'Ubah Profil Dokter' : 'Tambah Dokter'}
        description={item ? undefined : 'Akun login dokter dibuat bersamaan dengan profilnya.'}
        footer={
            <>
            <Button variant="secondary" onClick={onClose}>
                Batal
            </Button>
            <Button loading={saving} onClick={save}>
                Simpan
            </Button>
            </>
        }
        >
        <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
            <FormError message={formError} />
            </div>
            <TextField
            label="Nama lengkap & gelar"
            required
            className="sm:col-span-2"
            value={v.fullName}
            onChange={set('fullName')}
            error={errors.fullName}
            placeholder="dr. Nama Dokter, Sp.A"
            />
            <SelectField
            label="Poli / spesialisasi"
            required
            value={v.specialtyId}
            onChange={set('specialtyId')}
            error={errors.specialtyId}
            >
            <option value="">— Pilih poli —</option>
            {specs.map((s) => (
                <option key={s.id} value={s.id}>
                {s.name}
                </option>
            ))}
            </SelectField>
            <TextField
            label="No. STR (simulasi)"
            required
            value={v.strNumberSim}
            onChange={set('strNumberSim')}
            error={errors.strNumberSim}
            />
            <TextField
            label="Nomor telepon"
            type="tel"
            value={v.phone}
            onChange={set('phone')}
            error={errors.phone}
            />
            {!item ? (
            <>
                <TextField
                label="Nama pengguna (login)"
                required
                autoCapitalize="none"
                value={v.username}
                onChange={set('username')}
                error={errors.username}
                hint="Huruf kecil, angka, titik"
                />
                <TextField
                label="Kata sandi awal"
                required
                type="password"
                autoComplete="new-password"
                value={v.password}
                onChange={set('password')}
                error={errors.password}
                hint="Minimal 8 karakter, huruf dan angka"
                />
            </>
            ) : (
            <TextField label="Nama pengguna (login)" value={v.username} disabled />
            )}
        </div>
        </Modal>
    );
}

function SpecialtyDialog({ open, onClose, specs }) {
    const qc = useQueryClient();
    const toast = useToast();
    const [v, setV] = useState({ name: '', description: '' });
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState(null);
    async function add() {
        const r = validate(specialtySchema, v);
        setErrors(r.errors);
        setFormError(null);
        if (!r.data) return;
        try {
        await api('/api/specialties', { method: 'POST', body: v });
        toast.success('Poli ditambahkan', v.name);
        setV({ name: '', description: '' });
        qc.invalidateQueries({ queryKey: ['specialties'] });
        } catch (e) {
        setFormError(e.message);
        }
    }
    return (
        <Modal
        open={open}
        onOpenChange={(o) => !o && onClose()}
        size="lg"
        title="Kelola Poli / Spesialisasi"
        footer={<Button onClick={onClose}>Selesai</Button>}
        >
        <div className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-[1fr_auto] sm:items-end">
            <div className="space-y-3">
            <TextField
                label="Nama poli baru"
                value={v.name}
                onChange={(e) => setV({ ...v, name: e.target.value })}
                error={errors.name}
            />
            <TextAreaField
                label="Keterangan (opsional)"
                value={v.description}
                onChange={(e) => setV({ ...v, description: e.target.value })}
                rows={2}
            />
            </div>
            <Button icon={<Plus className="h-4 w-4" aria-hidden />} onClick={add}>
            Tambah
            </Button>
            <div className="sm:col-span-2">
            <FormError message={formError} />
            </div>
        </div>
        <ul className="mt-4 divide-y divide-slate-100">
            {specs.map((s) => (
            <li key={s.id} className="flex items-start justify-between gap-3 py-3">
                <div>
                <p className="font-semibold text-slate-900">{s.name}</p>
                {s.description && <p className="text-sm text-slate-600">{s.description}</p>}
                </div>
                <span className="whitespace-nowrap text-sm text-slate-600">{s.doctorCount} dokter</span>
            </li>
            ))}
        </ul>
        </Modal>
    );
    }
    export function DoctorsView() {
    const qc = useQueryClient();
    const toast = useToast();
    const [q, setQ] = useState('');
    const [dq, setDq] = useState('');
    const [specialtyId, setSpecialtyId] = useState('');
    const [status, setStatus] = useState('');
    const [form, setForm] = useState({ open: false, item: null });
    const [specOpen, setSpecOpen] = useState(false);
    const [toggle, setToggle] = useState(null);
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        const t = setTimeout(() => setDq(q), 300);
        return () => clearTimeout(t);
    }, [q]);
    const specs = useQuery({ queryKey: ['specialties'], queryFn: () => api('/api/specialties') });
    const docs = useQuery({
        queryKey: ['doctors', dq, specialtyId, status],
        queryFn: () => api('/api/doctors' + qs({ q: dq, specialtyId, status })),
    });
    async function doToggle() {
        if (!toggle) return;
        setBusy(true);
        try {
        await api(`/api/doctors/${toggle.id}`, { method: 'PATCH', body: { isActive: !toggle.isActive } });
        toast.success(toggle.isActive ? 'Dokter dinonaktifkan' : 'Dokter diaktifkan', toggle.fullName);
        qc.invalidateQueries({ queryKey: ['doctors'] });
        } catch (e) {
        toast.error('Tidak dapat mengubah status', e.message);
        } finally {
        setBusy(false);
        setToggle(null);
        }
    }
    return (
        <>
        <PageHeader
            title="Dokter & Poli"
            description="Kelola profil dokter, akun login, dan spesialisasi."
            actions={
            <>
                <Button
                variant="secondary"
                size="lg"
                icon={<Tags className="h-5 w-5" aria-hidden />}
                onClick={() => setSpecOpen(true)}
                >
                Kelola Poli
                </Button>
                <Button
                size="lg"
                icon={<Plus className="h-5 w-5" aria-hidden />}
                onClick={() => setForm({ open: true, item: null })}
                >
                Tambah Dokter
                </Button>
            </>
            }
        />
        <Card>
            <div className="mb-5 grid gap-3 sm:grid-cols-3">
            <TextField
                label="Cari nama dokter"
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Ketik nama…"
            />
            <SelectField label="Poli" value={specialtyId} onChange={(e) => setSpecialtyId(e.target.value)}>
                <option value="">Semua poli</option>
                {specs.data?.map((s) => (
                <option key={s.id} value={s.id}>
                    {s.name}
                </option>
                ))}
            </SelectField>
            <SelectField label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">Semua</option>
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
            </SelectField>
            </div>
            <DataTable
            rows={docs.data}
            loading={docs.isLoading}
            error={docs.isError ? docs.error.message : null}
            onRetry={() => docs.refetch()}
            rowKey={(r) => r.id}
            empty={{ title: 'Dokter tidak ditemukan', description: 'Ubah kata kunci atau filter pencarian.' }}
            columns={[
                {
                header: 'Nama dokter',
                primary: true,
                cell: (r) => <span className="font-semibold text-slate-900">{r.fullName}</span>,
                },
                { header: 'Poli', cell: (r) => r.specialty },
                {
                header: 'No. STR (sim)',
                cell: (r) => <span className="font-mono text-xs">{r.strNumberSim}</span>,
                },
                {
                header: 'Akun',
                hideOnMobile: true,
                cell: (r) => <span className="font-mono text-xs">{r.username}</span>,
                },
                { header: 'Status', cell: (r) => <ActiveBadge active={r.isActive} /> },
                {
                header: 'Aksi',
                mobileLabel: ' ',
                className: 'text-right',
                cell: (r) => (
                    <span className="inline-flex gap-1">
                    <IconButton label={`Ubah ${r.fullName}`} onClick={() => setForm({ open: true, item: r })}>
                        <Pencil className="h-5 w-5" aria-hidden />
                    </IconButton>
                    <IconButton
                        label={`${r.isActive ? 'Nonaktifkan' : 'Aktifkan'} ${r.fullName}`}
                        className={r.isActive ? 'text-danger hover:bg-danger-soft' : 'text-success'}
                        onClick={() => setToggle(r)}
                    >
                        <Power className="h-5 w-5" aria-hidden />
                    </IconButton>
                    </span>
                ),
                },
            ]}
            />
        </Card>
        <DoctorForm
            open={form.open}
            item={form.item}
            specs={specs.data ?? []}
            onClose={() => setForm({ open: false, item: null })}
        />
        <SpecialtyDialog open={specOpen} onClose={() => setSpecOpen(false)} specs={specs.data ?? []} />
        <ConfirmDialog
            open={!!toggle}
            onOpenChange={(o) => !o && setToggle(null)}
            destructive={toggle?.isActive}
            loading={busy}
            title={toggle?.isActive ? `Nonaktifkan ${toggle?.fullName}?` : `Aktifkan ${toggle?.fullName}?`}
            confirmLabel={toggle?.isActive ? 'Ya, nonaktifkan' : 'Ya, aktifkan'}
            message={
            toggle?.isActive
                ? 'Dokter tidak dapat menerima antrean baru dan akun login-nya tidak bisa dipakai masuk.'
                : 'Dokter dapat kembali menerima antrean dan masuk ke aplikasi.'
            }
            onConfirm={doToggle}
        />
    </>
    );
}
