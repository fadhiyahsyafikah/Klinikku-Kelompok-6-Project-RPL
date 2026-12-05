'use client';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Clock, Pencil, Plus, Users } from 'lucide-react';
import { api, ApiError } from '@/lib/client-api';
import { Badge, Card, PageHeader } from '@/components/ui/data';
import { Button } from '@/components/ui/button';
import { Modal, ConfirmDialog } from '@/components/ui/dialog';
import { FormError, SelectField, TextField } from '@/components/ui/form';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { useToast } from '@/components/ui/toast';
import { DAY_NAMES, DAY_ORDER } from '@/lib/constants';
import { dayOfWeekOf, todayStr } from '@/lib/dates';
import { scheduleSchema, validate } from '@/lib/validators';
import { cn } from '@/lib/utils';

const DAYS_PER_PAGE = 4;

function ScheduleForm({ open, onClose, item, doctors }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [v, setV] = useState({
    doctorId: '',
    dayOfWeek: '1',
    startTime: '08:00',
    endTime: '12:00',
    quota: '20',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if (!open) return;
    setErrors({});
    setFormError(null);
    setV(
      item
        ? {
            doctorId: item.doctorId,
            dayOfWeek: String(item.dayOfWeek),
            startTime: item.startTime,
            endTime: item.endTime,
            quota: String(item.quota),
          }
        : { doctorId: '', dayOfWeek: '1', startTime: '08:00', endTime: '12:00', quota: '20' },
    );
  }, [open, item]);
  async function call(body, okMsg) {
    setSaving(true);
    setFormError(null);
    try {
      await api(item ? `/api/schedules/${item.id}` : '/api/schedules', {
        method: item ? 'PATCH' : 'POST',
        body,
      });
      toast.success(okMsg);
      qc.invalidateQueries({ queryKey: ['schedules'] });
      setConfirm(false);
      onClose();
    } catch (e) {
      if (e instanceof ApiError) {
        setErrors(e.fields ?? {});
        setFormError(e.message);
      }
      setConfirm(false);
    } finally {
      setSaving(false);
    }
  }
  function save() {
    const r = validate(scheduleSchema, v);
    setErrors(r.errors);
    if (!r.data) return;
    call(
      item
        ? {
            dayOfWeek: r.data.dayOfWeek,
            startTime: r.data.startTime,
            endTime: r.data.endTime,
            quota: r.data.quota,
          }
        : r.data,
      item ? 'Jadwal diperbarui' : 'Jadwal ditambahkan',
    );
  }
  return (
    <>
      <Modal
        open={open}
        onOpenChange={(o) => !o && onClose()}
        title={item ? 'Ubah Jadwal Praktik' : 'Tambah Jadwal Praktik'}
        description={item?.doctorName}
        footer={
          <>
            {item && (
              <Button
                variant={item.isActive ? 'destructive' : 'secondary'}
                className="sm:mr-auto"
                onClick={() =>
                  item.isActive ? setConfirm(true) : call({ isActive: true }, 'Jadwal diaktifkan')
                }
              >
                {item.isActive ? 'Nonaktifkan' : 'Aktifkan kembali'}
              </Button>
            )}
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
          {!item && (
            <SelectField
              label="Dokter"
              required
              className="sm:col-span-2"
              value={v.doctorId}
              onChange={(e) => setV({ ...v, doctorId: e.target.value })}
              error={errors.doctorId}
            >
              <option value="">— Pilih dokter —</option>
              {doctors
                .filter((d) => d.isActive)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName} · {d.specialty}
                  </option>
                ))}
            </SelectField>
          )}
          <SelectField
            label="Hari"
            required
            value={v.dayOfWeek}
            onChange={(e) => setV({ ...v, dayOfWeek: e.target.value })}
            error={errors.dayOfWeek}
          >
            {DAY_ORDER.map((d) => (
              <option key={d} value={d}>
                {DAY_NAMES[d]}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Kuota pasien"
            required
            type="number"
            min={1}
            inputMode="numeric"
            value={v.quota}
            onChange={(e) => setV({ ...v, quota: e.target.value })}
            error={errors.quota}
          />
          <TextField
            label="Jam mulai"
            required
            type="time"
            value={v.startTime}
            onChange={(e) => setV({ ...v, startTime: e.target.value })}
            error={errors.startTime}
          />
          <TextField
            label="Jam selesai"
            required
            type="time"
            value={v.endTime}
            onChange={(e) => setV({ ...v, endTime: e.target.value })}
            error={errors.endTime}
          />
        </div>
      </Modal>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        destructive
        loading={saving}
        confirmLabel="Ya, nonaktifkan"
        title="Nonaktifkan jadwal ini?"
        message={`Jadwal ${item?.doctorName ?? ''} hari ${item ? DAY_NAMES[item.dayOfWeek] : ''} tidak akan menerima antrean baru.`}
        onConfirm={() => call({ isActive: false }, 'Jadwal dinonaktifkan')}
      />
    </>
  );
}

/** Tampilan mingguan dengan pagination per kelompok hari. Admin dapat menambah/mengubah; peran lain hanya melihat. */
export function SchedulesView({ canEdit, showDoctorFilter }) {
  const [doctorId, setDoctorId] = useState('');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState({ open: false, item: null });
  const q = useQuery({
    queryKey: ['schedules', doctorId, canEdit],
    queryFn: () =>
      api(`/api/schedules?${canEdit ? 'includeInactive=1&' : ''}${doctorId ? `doctorId=${doctorId}` : ''}`),
  });
  const docs = useQuery({
    queryKey: ['doctors', 'all'],
    enabled: showDoctorFilter || canEdit,
    queryFn: () => api('/api/doctors'),
  });
  const today = dayOfWeekOf(todayStr());

  const totalPages = Math.ceil(DAY_ORDER.length / DAYS_PER_PAGE);
  const visibleDays = DAY_ORDER.slice((page - 1) * DAYS_PER_PAGE, page * DAYS_PER_PAGE);
  const firstDayName = DAY_NAMES[visibleDays[0]];
  const lastDayName = DAY_NAMES[visibleDays[visibleDays.length - 1]];

  return (
    <>
      <PageHeader
        title="Jadwal Pelayanan"
        description={
          canEdit ? 'Atur hari, jam, dan kuota praktik dokter.' : 'Jadwal praktik dokter (hanya lihat).'
        }
        actions={
          canEdit && (
            <Button
              size="lg"
              icon={<Plus className="h-5 w-5" aria-hidden />}
              onClick={() => setForm({ open: true, item: null })}
            >
              Tambah Jadwal
            </Button>
          )
        }
      />
      {showDoctorFilter && (
        <Card className="mb-4 !p-4">
          <SelectField
            label="Tampilkan jadwal dokter"
            value={doctorId}
            onChange={(e) => {
              setDoctorId(e.target.value);
              setPage(1);
            }}
            className="max-w-md"
          >
            <option value="">Semua dokter</option>
            {docs.data?.map((d) => (
              <option key={d.id} value={d.id}>
                {d.fullName} · {d.specialty}
              </option>
            ))}
          </SelectField>
        </Card>
      )}
      {q.isError ? (
        <Card>
          <ErrorState message={q.error.message} onRetry={() => q.refetch()} />
        </Card>
      ) : !q.data ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : q.data.length === 0 ? (
        <Card>
          <EmptyState
            title="Belum ada jadwal"
            description={
              canEdit
                ? 'Tambahkan jadwal praktik dokter untuk mulai menerima antrean.'
                : 'Belum ada jadwal praktik.'
            }
            action={
              canEdit ? (
                <Button
                  onClick={() => setForm({ open: true, item: null })}
                  icon={<Plus className="h-4 w-4" aria-hidden />}
                >
                  Tambah Jadwal
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {visibleDays.map((d) => {
              const items = q.data.filter((s) => s.dayOfWeek === d);
              return (
                <section
                  key={d}
                  aria-labelledby={`hari-${d}`}
                  className={cn(
                    'rounded-xl border bg-white p-3',
                    d === today ? 'border-primary-500 ring-1 ring-primary-500' : 'border-slate-200',
                  )}
                >
                  <h3 id={`hari-${d}`} className="mb-2 flex items-center justify-between !text-base">
                    {DAY_NAMES[d]} {d === today && <Badge tone="primary">Hari ini</Badge>}
                  </h3>
                  {items.length === 0 ? (
                    <p className="py-3 text-sm text-slate-500">Tidak ada praktik</p>
                  ) : (
                    <ul className="space-y-2">
                      {items.map((s) => (
                        <li
                          key={s.id}
                          className={cn(
                            'rounded-lg border p-3',
                            s.isActive
                              ? 'border-slate-200 bg-slate-50'
                              : 'border-dashed border-slate-300 bg-white opacity-70',
                          )}
                        >
                          <p className="font-semibold leading-snug text-slate-900">{s.doctorName}</p>
                          <p className="text-xs text-slate-600">{s.specialty}</p>
                          <p className="mt-2 flex items-center gap-1 text-sm">
                            <Clock className="h-4 w-4 text-primary-700" aria-hidden />{' '}
                            <span className="font-mono">
                              {s.startTime}–{s.endTime}
                            </span>
                          </p>
                          <p className="flex items-center gap-1 text-sm">
                            <Users className="h-4 w-4 text-primary-700" aria-hidden /> Kuota {s.quota}
                          </p>
                          {!s.isActive && <Badge className="mt-2">Nonaktif</Badge>}
                          {canEdit && (
                            <Button
                              size="sm"
                              variant="secondary"
                              className="mt-2 w-full"
                              icon={<Pencil className="h-4 w-4" aria-hidden />}
                              onClick={() => setForm({ open: true, item: s })}
                            >
                              Ubah
                            </Button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>

          <div className="mt-4 flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 sm:flex-row">
            <p className="text-sm text-slate-600">
              Menampilkan hari <span className="font-semibold text-slate-900">{firstDayName}</span> –{' '}
              <span className="font-semibold text-slate-900">{lastDayName}</span> (Halaman {page} dari{' '}
              {totalPages})
            </p>
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="secondary"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                icon={<ChevronLeft className="h-4 w-4" aria-hidden />}
              >
                Sebelumnya
              </Button>
              {Array.from({ length: totalPages }, (_, idx) => {
                const p = idx + 1;
                return (
                  <Button
                    key={p}
                    size="sm"
                    variant={page === p ? undefined : 'secondary'}
                    onClick={() => setPage(p)}
                    aria-current={page === p ? 'page' : undefined}
                  >
                    {p}
                  </Button>
                );
              })}
              <Button
                size="sm"
                variant="secondary"
                disabled={page === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <span>Berikutnya</span>
                <ChevronRight className="h-4 w-4" aria-hidden />
              </Button>
            </div>
          </div>
        </>
      )}
      {canEdit && (
        <ScheduleForm
          open={form.open}
          item={form.item}
          doctors={docs.data ?? []}
          onClose={() => setForm({ open: false, item: null })}
        />
      )}
    </>
  );
}