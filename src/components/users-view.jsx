'use client';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Pencil, Plus, Power } from 'lucide-react';
import { api, ApiError } from '@/lib/client-api';
import { ActiveBadge, Badge, Card, DataTable, PageHeader, RoleBadge } from '@/components/ui/data';
import { Button, IconButton } from '@/components/ui/button';
import { ConfirmDialog, Modal } from '@/components/ui/dialog';
import { FormError, SelectField, TextField } from '@/components/ui/form';
import { useToast } from '@/components/ui/toast';
import { fmtDateTime } from '@/lib/dates';
import { password, userCreateSchema, validate } from '@/lib/validators';
function UserForm({ open, onClose, item }) {
    const qc = useQueryClient();
    const toast = useToast();
    const blank = { username: '', fullName: '', role: '', password: '', newPassword: '' };
    const [v, setV] = useState(blank);
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState(null);
    const [saving, setSaving] = useState(false);
    useEffect(() => {
        if (open) {
        setErrors({});
        setFormError(null);
        setV(item ? { ...blank, username: item.username, fullName: item.fullName } : blank);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, item]);
    async function save() {
        setFormError(null);
        let body;
        if (!item) {
        const r = validate(userCreateSchema, v);
        setErrors(r.errors);
        if (!r.data) return;
        body = r.data;
        } else {
        body = {};
        if (item.role !== 'DOKTER' && v.fullName.trim() && v.fullName !== item.fullName)
            body.fullName = v.fullName.trim();
        if (v.newPassword) {
            const p = password.safeParse(v.newPassword);
            if (!p.success) return setErrors({ newPassword: p.error.issues[0].message });
            body.newPassword = v.newPassword;
        }
        if (!Object.keys(body).length) return onClose();
        }
        setSaving(true);
        try {
        await api(item ? `/api/users/${item.id}` : '/api/users', { method: item ? 'PATCH' : 'POST', body });
        toast.success(
            item
            ? body.newPassword
                ? 'Kata sandi berhasil direset'
                : 'Akun diperbarui'
            : 'Akun berhasil dibuat',
            v.username,
        );
        qc.invalidateQueries({ queryKey: ['users'] });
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
        title={item ? 'Ubah Akun' : 'Tambah Akun'}
        description={
            item ? item.username : 'Untuk Admin dan Resepsionis. Akun dokter dibuat lewat menu Dokter & Poli.'
        }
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
        <div className="grid gap-4">
            <FormError message={formError} />
            {!item && (
            <TextField
                label="Nama pengguna (login)"
                required
                autoCapitalize="none"
                value={v.username}
                onChange={(e) => setV({ ...v, username: e.target.value })}
                error={errors.username}
            />
            )}
            {(!item || item.role !== 'DOKTER') && (
            <TextField
                label="Nama lengkap"
                required
                value={v.fullName}
                onChange={(e) => setV({ ...v, fullName: e.target.value })}
                error={errors.fullName}
            />
            )}
            {!item && (
            <SelectField
                label="Peran"
                required
                value={v.role}
                onChange={(e) => setV({ ...v, role: e.target.value })}
                error={errors.role}
            >
                <option value="">— Pilih peran —</option>
                <option value="ADMIN">Admin</option>
                <option value="RESEPSIONIS">Resepsionis</option>
            </SelectField>
            )}
            {!item ? (
            <TextField
                label="Kata sandi awal"
                required
                type="password"
                autoComplete="new-password"
                value={v.password}
                onChange={(e) => setV({ ...v, password: e.target.value })}
                error={errors.password}
                hint="Minimal 8 karakter, huruf dan angka"
            />
            ) : (
            <TextField
                label="Reset kata sandi (kosongkan bila tidak diubah)"
                type="password"
                autoComplete="new-password"
                value={v.newPassword}
                onChange={(e) => setV({ ...v, newPassword: e.target.value })}
                error={errors.newPassword}
                hint="Akun yang terkunci akan otomatis terbuka."
            />
            )}
        </div>
        </Modal>
    );
}
export function UsersView() {
    const qc = useQueryClient();
    const toast = useToast();
    const [role, setRole] = useState('');
    const [form, setForm] = useState({ open: false, item: null });
    const [toggle, setToggle] = useState(null);
    const [busy, setBusy] = useState(false);
    const users = useQuery({
        queryKey: ['users', role],
        queryFn: () => api('/api/users' + (role ? `?role=${role}` : '')),
    });
    async function doToggle() {
        if (!toggle) return;
        setBusy(true);
        try {
        await api(`/api/users/${toggle.id}`, { method: 'PATCH', body: { isActive: !toggle.isActive } });
        toast.success(toggle.isActive ? 'Akun dinonaktifkan' : 'Akun diaktifkan', toggle.username);
        qc.invalidateQueries({ queryKey: ['users'] });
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
            title="Pengguna"
            description="Kelola akun staf, peran, dan kata sandi."
            actions={
            <Button
                size="lg"
                icon={<Plus className="h-5 w-5" aria-hidden />}
                onClick={() => setForm({ open: true, item: null })}
            >
                Tambah Akun
            </Button>
            }
        />
        <Card>
            <SelectField
            label="Filter peran"
            className="mb-5 max-w-xs"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            >
            <option value="">Semua peran</option>
            <option value="ADMIN">Admin</option>
            <option value="RESEPSIONIS">Resepsionis</option>
            <option value="DOKTER">Dokter</option>
            </SelectField>
            <DataTable
            rows={users.data}
            loading={users.isLoading}
            error={users.isError ? users.error.message : null}
            onRetry={() => users.refetch()}
            rowKey={(r) => r.id}
            empty={{ title: 'Belum ada akun' }}
            columns={[
                {
                header: 'Nama',
                primary: true,
                cell: (r) => <span className="font-semibold text-slate-900">{r.fullName}</span>,
                },
                { header: 'Nama pengguna', cell: (r) => <span className="font-mono text-xs">{r.username}</span> },
                { header: 'Peran', cell: (r) => <RoleBadge role={r.role} /> },
                {
                header: 'Status',
                cell: (r) => (
                    <span className="inline-flex flex-wrap gap-1">
                    <ActiveBadge active={r.isActive} />
                    {r.lockedUntil && new Date(r.lockedUntil) > new Date() && (
                        <Badge tone="warning">Terkunci</Badge>
                    )}
                    </span>
                ),
                },
                {
                header: 'Terakhir masuk',
                hideOnMobile: true,
                cell: (r) => <span className="text-xs">{fmtDateTime(r.lastLoginAt)}</span>,
                },
                {
                header: 'Aksi',
                mobileLabel: ' ',
                className: 'text-right',
                cell: (r) => (
                    <span className="inline-flex gap-1">
                    <IconButton
                        label={`Ubah / reset kata sandi ${r.username}`}
                        onClick={() => setForm({ open: true, item: r })}
                    >
                        {r.role === 'DOKTER' ? (
                        <KeyRound className="h-5 w-5" aria-hidden />
                        ) : (
                        <Pencil className="h-5 w-5" aria-hidden />
                        )}
                    </IconButton>
                    {r.role !== 'DOKTER' && (
                        <IconButton
                        label={`${r.isActive ? 'Nonaktifkan' : 'Aktifkan'} ${r.username}`}
                        className={r.isActive ? 'text-danger hover:bg-danger-soft' : 'text-success'}
                        onClick={() => setToggle(r)}
                        >
                        <Power className="h-5 w-5" aria-hidden />
                        </IconButton>
                    )}
                    </span>
                ),
                },
            ]}
            />
        </Card>
        <UserForm open={form.open} item={form.item} onClose={() => setForm({ open: false, item: null })} />
        <ConfirmDialog
            open={!!toggle}
            onOpenChange={(o) => !o && setToggle(null)}
            destructive={toggle?.isActive}
            loading={busy}
            title={
            toggle?.isActive ? `Nonaktifkan akun ${toggle?.username}?` : `Aktifkan akun ${toggle?.username}?`
            }
            confirmLabel={toggle?.isActive ? 'Ya, nonaktifkan' : 'Ya, aktifkan'}
            message={
            toggle?.isActive
                ? 'Pengguna ini tidak akan bisa masuk ke aplikasi sampai diaktifkan kembali.'
                : 'Pengguna dapat masuk kembali ke aplikasi.'
            }
            onConfirm={doToggle}
        />
        </>
    );
}
