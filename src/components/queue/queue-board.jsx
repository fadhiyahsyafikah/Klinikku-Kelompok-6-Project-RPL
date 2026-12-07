'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, FileText, Megaphone, Plus, Printer, SkipForward, UserCheck, Info } from 'lucide-react';
import { api } from '@/lib/client-api';
import { Button, IconButton } from '@/components/ui/button';
import { Card, PageHeader, StatusBadge } from '@/components/ui/data';
import { ConfirmDialog } from '@/components/ui/dialog';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { useToast } from '@/components/ui/toast';
import { CreateQueueDialog } from './create-queue-dialog';
import { TicketDialog } from './ticket-dialog';
import { cn } from '@/lib/utils';
import { fmtDate } from '@/lib/dates';
import { MAX_SKIPPED } from '@/lib/constants';
const TITLE = {
  resepsionis: [
    'Antrean Hari Ini',
    'Buat antrean untuk pasien dan kelola pemanggilan. Halaman diperbarui otomatis.',
  ],
  dokter: ['Antrean Saya', 'Panggil pasien berikutnya, periksa, lalu isi rekam pelayanan.'],
  admin: ['Antrean Hari Ini', 'Pantauan antrean seluruh dokter (hanya lihat).'],
};
export function QueueBoardView({ mode }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [createOpen, setCreateOpen] = useState(false);
  const [ticket, setTicket] = useState(null);
  const [confirm, setConfirm] = useState(null);
  // FR-ANT-07: polling 5 detik tanpa memuat ulang halaman
  const q = useQuery({ queryKey: ['boards'], queryFn: () => api('/api/queues'), refetchInterval: 5_000 });
  const run = useMutation({
    mutationFn: ({ url, body }) => api(url, { method: 'POST', body: body ?? {} }),
    onSuccess: (d, v) => {
      if (v.url.endsWith('call-next')) toast.success(`Antrean nomor ${d.number} dipanggil`, d.patientName);
      else if (v.url.endsWith('/attend'))
        toast.success(`Nomor ${d.number}: pasien hadir`, 'Silakan mulai pemeriksaan.');
      else if (v.url.endsWith('/skip'))
        toast.info(
          `Nomor ${d.number} dilewati`,
          d.status === 'DIBATALKAN'
            ? `Sudah dilewati ${MAX_SKIPPED} kali, antrean dibatalkan.`
            : 'Akan dipanggil lagi setelah antrean lain.',
        );
      else toast.success(`Antrean nomor ${d.number} dibatalkan`);
      qc.invalidateQueries({ queryKey: ['boards'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (e) => {
      toast.error('Tidak dapat memproses', e.message);
      qc.invalidateQueries({ queryKey: ['boards'] });
    },
  });
  const act = (url, body) => run.mutate({ url, body });
  const canAct = mode !== 'admin';
  const header = (
    <PageHeader
      title={TITLE[mode][0]}
      description={q.data ? `${fmtDate(q.data.date)} · ${TITLE[mode][1]}` : TITLE[mode][1]}
      actions={
        mode === 'resepsionis' && (
          <Button
            size="lg"
            icon={<Plus className="h-5 w-5" aria-hidden />}
            onClick={() => setCreateOpen(true)}
          >
            Buat Antrean
          </Button>
        )
      }
    />
  );
  if (q.isError)
    return (
      <>
        {header}
        <Card>
          <ErrorState message={q.error.message} onRetry={() => q.refetch()} />
        </Card>
      </>
    );
  if (!q.data)
    return (
      <>
        {header}
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-56" />
          ))}
        </div>
      </>
    );
  const boards = q.data.boards;
  return (
    <>
      {header}
      {boards.length === 0 ? (
        <Card>
          <EmptyState
            title={
              mode === 'dokter' ? 'Anda tidak praktik hari ini' : 'Belum ada dokter yang praktik hari ini'
            }
            description="Jadwal praktik diatur oleh Admin pada menu Jadwal Pelayanan."
          />
        </Card>
      ) : (
        <div className="space-y-6">
          {boards.map((b) => {
            const cannotCall = b.waiting === 0 || !!b.current;
            const reason = b.current
              ? b.current.status === 'SEDANG_DIPERIKSA'
                ? 'Dokter sedang memeriksa pasien.'
                : 'Masih ada pasien yang dipanggil.'
              : b.waiting === 0
                ? 'Tidak ada pasien yang menunggu.'
                : '';
            return (
              <Card key={b.scheduleId} className="!p-0 overflow-hidden">
                <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                  <div>
                    <h2 className="!text-xl">{b.doctor.fullName}</h2>
                    <p className="text-slate-600">
                      Poli {b.doctor.specialty} · {b.startTime}–{b.endTime} WITA
                    </p>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="h-2 w-40 overflow-hidden rounded-full bg-slate-200" aria-hidden>
                        <div
                          className="h-full bg-primary-600"
                          style={{ width: `${Math.min(100, (b.used / b.quota) * 100)}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium text-slate-700">
                        {b.used}/{b.quota} terisi · {b.remaining > 0 ? `sisa ${b.remaining}` : 'penuh'}
                      </span>
                    </div>
                  </div>
                  {canAct && (
                    <div className="sm:text-right">
                      <Button
                        size="lg"
                        icon={<Megaphone className="h-5 w-5" aria-hidden />}
                        disabled={cannotCall || run.isPending}
                        loading={
                          run.isPending &&
                          run.variables?.url.endsWith('call-next') &&
                          run.variables?.body !== undefined &&
                          run.variables.body.scheduleId === b.scheduleId
                        }
                        onClick={() => act('/api/queues/call-next', { scheduleId: b.scheduleId })}
                      >
                        Panggil Berikutnya
                      </Button>
                      {cannotCall && <p className="mt-1 text-xs text-slate-600">{reason}</p>}
                    </div>
                  )}
                </div>

                <div className="grid gap-0 lg:grid-cols-[260px_1fr]">
                  <div
                    className="flex flex-col items-center justify-center border-b border-slate-200 bg-primary-50 p-6 text-center lg:border-b-0 lg:border-r"
                    aria-live="polite"
                  >
                    <p className="text-sm font-semibold uppercase tracking-wide text-primary-900">
                      Sedang dipanggil
                    </p>
                    {b.current ? (
                      <>
                        <p className="my-1 font-mono text-6xl font-bold leading-none text-primary-900">
                          {b.current.number}
                        </p>
                        <p className="font-medium text-slate-900">{b.current.patient?.name}</p>
                        <StatusBadge status={b.current.status} className="mt-2" />
                      </>
                    ) : (
                      <p className="my-4 text-3xl font-bold text-slate-400">—</p>
                    )}
                    <p className="mt-3 text-xs text-slate-600">
                      Menunggu: <b>{b.waiting}</b> pasien
                    </p>
                  </div>

                  <div>
                    {b.tickets.length === 0 ? (
                      <EmptyState
                        title="Belum ada antrean"
                        description="Antrean akan muncul di sini setelah pasien didaftarkan."
                        action={
                          mode === 'resepsionis' && b.isOpen ? (
                            <Button
                              icon={<Plus className="h-4 w-4" aria-hidden />}
                              onClick={() => setCreateOpen(true)}
                            >
                              Buat Antrean
                            </Button>
                          ) : undefined
                        }
                      />
                    ) : (
                      <ul className="divide-y divide-slate-100">
                        {b.tickets.map((t) => (
                          <li
                            key={t.id}
                            className={cn(
                              'flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:px-6',
                              (t.status === 'SELESAI' || t.status === 'DIBATALKAN') && 'bg-slate-50/70',
                            )}
                          >
                            <span className="w-14 shrink-0 font-mono text-3xl font-bold text-slate-900">
                              {t.number}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-base font-semibold text-slate-900">
                                {t.patient?.name}
                              </p>
                              <p className="text-xs text-slate-600">
                                <span className="font-mono">{t.patient?.medicalRecordNo}</span> ·{' '}
                                {t.patient?.age} th · {t.patient?.gender === 'L' ? 'Laki-laki' : 'Perempuan'}
                              </p>
                              {t.chiefComplaint && (
                                <p className="mt-0.5 truncate text-sm text-slate-700">
                                  Keluhan: {t.chiefComplaint}
                                </p>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <StatusBadge status={t.status} />
                              {t.skippedCount > 0 && t.status === 'DILEWATI' && (
                                <span className="text-xs text-slate-600">({t.skippedCount}×)</span>
                              )}
                              {canAct && t.status === 'DIPANGGIL' && (
                                <>
                                  <Button
                                    size="sm"
                                    icon={<UserCheck className="h-4 w-4" aria-hidden />}
                                    disabled={run.isPending}
                                    onClick={() => act(`/api/queues/${t.id}/attend`)}
                                  >
                                    Pasien hadir
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    icon={<SkipForward className="h-4 w-4" aria-hidden />}
                                    disabled={run.isPending}
                                    onClick={() => act(`/api/queues/${t.id}/skip`)}
                                  >
                                    Tidak hadir
                                  </Button>
                                </>
                              )}
                              {mode === 'dokter' && t.status === 'SEDANG_DIPERIKSA' && t.visitId && (
                                <Link
                                  href={`/dokter/records/${t.visitId}`}
                                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-primary-700 px-3 text-sm font-medium text-white hover:bg-primary-600"
                                >
                                  <FileText className="h-4 w-4" aria-hidden /> Isi rekam
                                </Link>
                              )}
                              {canAct && ['MENUNGGU', 'DIPANGGIL', 'DILEWATI'].includes(t.status) && (
                                <IconButton
                                  label={`Batalkan antrean nomor ${t.number}`}
                                  className="text-danger hover:bg-danger-soft"
                                  disabled={run.isPending}
                                  onClick={() => setConfirm({ t })}
                                >
                                  <Ban className="h-5 w-5" aria-hidden />
                                </IconButton>
                              )}
                              {mode === 'resepsionis' &&
                                t.patient &&
                                ['MENUNGGU', 'DILEWATI', 'DIPANGGIL'].includes(t.status) && (
                                  <IconButton
                                    label={`Cetak tiket nomor ${t.number}`}
                                    onClick={() =>
                                      setTicket({
                                        number: t.number,
                                        doctorName: b.doctor.fullName,
                                        specialty: b.doctor.specialty,
                                        patientName: t.patient.name,
                                        medicalRecordNo: t.patient.medicalRecordNo,
                                        date: q.data.date,
                                      })
                                    }
                                  >
                                    <Printer className="h-5 w-5" aria-hidden />
                                  </IconButton>
                                )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
          <p className="flex items-center gap-2 text-sm text-slate-600">
            <Info className="h-4 w-4" aria-hidden /> Pasien yang tidak hadir saat dipanggil akan dilewati dan
            dipanggil lagi di akhir antrean. Setelah {MAX_SKIPPED} kali dilewati, antrean dibatalkan.
          </p>
        </div>
      )}

      {mode === 'resepsionis' && <CreateQueueDialog open={createOpen} onOpenChange={setCreateOpen} />}
      <TicketDialog ticket={ticket} onClose={() => setTicket(null)} />
      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(o) => !o && setConfirm(null)}
        destructive
        confirmLabel="Ya, batalkan antrean"
        loading={run.isPending}
        title={`Batalkan antrean nomor ${confirm?.t.number ?? ''}?`}
        message={`Antrean ${confirm?.t.patient?.name ?? ''} akan dibatalkan dan tidak dapat dikembalikan. Pasien perlu mendaftar ulang bila masih ingin berobat.`}
        onConfirm={() => {
          if (confirm) {
            act(`/api/queues/${confirm.t.id}/cancel`);
            setConfirm(null);
          }
        }}
      />
    </>
  );
}
