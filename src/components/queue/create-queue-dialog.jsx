'use client';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Check, Search, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/dialog';
import { FormError, TextAreaField } from '@/components/ui/form';
import { Spinner } from '@/components/ui/feedback';
import { useToast } from '@/components/ui/toast';
import { PatientFormDialog } from '@/components/forms/patient-form-dialog';
import { TicketDialog } from './ticket-dialog';
import { api, qs } from '@/lib/client-api';
import { cn } from '@/lib/utils';
const STEPS = ['Pilih pasien', 'Pilih dokter', 'Konfirmasi'];
function useDebounced(v, ms = 300) {
  const [d, setD] = useState(v);
  useEffect(() => {
    const t = setTimeout(() => setD(v), ms);
    return () => clearTimeout(t);
  }, [v, ms]);
  return d;
}
/** Alur 3 langkah: 1) pilih/daftar pasien -> 2) pilih dokter praktik hari ini (sisa kuota) -> 3) konfirmasi & terbitkan tiket. */
export function CreateQueueDialog({ open, onOpenChange, initialPatient }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [patient, setPatient] = useState(null);
  const [scheduleId, setScheduleId] = useState(null);
  const [complaint, setComplaint] = useState('');
  const [search, setSearch] = useState('');
  const [newOpen, setNewOpen] = useState(false);
  const [err, setErr] = useState(null);
  const [ticket, setTicket] = useState(null);
  const dq = useDebounced(search);
  useEffect(() => {
    if (open) {
      setStep(initialPatient ? 2 : 1);
      setPatient(initialPatient ?? null);
      setScheduleId(null);
      setComplaint('');
      setSearch('');
      setErr(null);
    }
  }, [open, initialPatient]);
  const results = useQuery({
    queryKey: ['patients', 'pick', dq],
    enabled: open && step === 1 && dq.trim().length >= 2,
    queryFn: () => api('/api/patients' + qs({ q: dq })),
  });
  const boards = useQuery({
    queryKey: ['boards'],
    enabled: open && step >= 2,
    queryFn: () => api('/api/queues'),
    refetchInterval: 5_000,
  });
  const board = boards.data?.boards.find((b) => b.scheduleId === scheduleId);
  const create = useMutation({
    mutationFn: () =>
      api('/api/queues', {
        method: 'POST',
        body: { patientId: patient.id, scheduleId, chiefComplaint: complaint },
      }),
    onSuccess: (d) => {
      toast.success(`Antrean nomor ${d.number} berhasil dibuat`, `${d.patient.name} · ${d.doctorName}`);
      qc.invalidateQueries({ queryKey: ['boards'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      onOpenChange(false);
      setTicket({
        number: d.number,
        doctorName: d.doctorName,
        specialty: board?.doctor.specialty,
        patientName: d.patient.name,
        medicalRecordNo: d.patient.medicalRecordNo,
        date: d.date,
        remaining: d.remaining,
      });
    },
    onError: (e) => {
      setErr(e.message);
      qc.invalidateQueries({ queryKey: ['boards'] });
    },
  });
  const pick = (p) => {
    setPatient(p);
    setStep(2);
    setErr(null);
  };
  return (
    <>
      <Modal
        open={open}
        onOpenChange={onOpenChange}
        size="lg"
        title="Buat Antrean"
        description={`Langkah ${step} dari 3: ${STEPS[step - 1]}`}
        footer={
          <>
            {step > 1 && (
              <Button
                variant="secondary"
                icon={<ArrowLeft className="h-4 w-4" aria-hidden />}
                onClick={() => {
                  setStep(step - 1);
                  setErr(null);
                }}
              >
                Kembali
              </Button>
            )}
            {step === 2 && (
              <Button disabled={!board || board.remaining <= 0 || !board.isOpen} onClick={() => setStep(3)}>
                Lanjut
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Button>
            )}
            {step === 3 && (
              <Button
                size="lg"
                loading={create.isPending}
                icon={<Check className="h-5 w-5" aria-hidden />}
                onClick={() => {
                  setErr(null);
                  create.mutate();
                }}
              >
                Terbitkan Tiket Antrean
              </Button>
            )}
          </>
        }
      >
        {/* Indikator langkah */}
        <ol className="mb-5 flex items-center gap-2" aria-label="Langkah pembuatan antrean">
          {STEPS.map((s, i) => (
            <li
              key={s}
              className="flex flex-1 items-center gap-2"
              aria-current={step === i + 1 ? 'step' : undefined}
            >
              <span
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold',
                  step > i + 1
                    ? 'bg-success text-white'
                    : step === i + 1
                      ? 'bg-primary-700 text-white'
                      : 'bg-slate-200 text-slate-600',
                )}
              >
                {step > i + 1 ? <Check className="h-4 w-4" aria-hidden /> : i + 1}
              </span>
              <span
                className={cn(
                  'hidden text-sm sm:inline',
                  step === i + 1 ? 'font-semibold text-slate-900' : 'text-slate-600',
                )}
              >
                {s}
              </span>
              {i < 2 && <span className="h-px flex-1 bg-slate-300" aria-hidden />}
            </li>
          ))}
        </ol>

        {step === 1 && (
          <div>
            <label htmlFor="cari-pasien" className="mb-1.5 block font-medium text-slate-800">
              Cari pasien lama
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500"
                aria-hidden
              />
              <input
                id="cari-pasien"
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Ketik nama, No. RM, atau NIK…"
                className="block min-h-[52px] w-full rounded-lg border border-slate-300 bg-white pl-11 pr-3 text-base"
                autoComplete="off"
              />
            </div>
            <div className="mt-3 min-h-[120px]" aria-live="polite">
              {dq.trim().length < 2 ? (
                <p className="py-6 text-center text-slate-600">Ketik minimal 2 huruf untuk mencari.</p>
              ) : results.isFetching ? (
                <div className="flex justify-center py-6">
                  <Spinner />
                </div>
              ) : results.data?.items.length ? (
                <ul className="space-y-2">
                  {results.data.items.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() =>
                          pick({
                            id: p.id,
                            medicalRecordNo: p.medicalRecordNo,
                            fullName: p.fullName,
                            age: p.age,
                            gender: p.gender,
                          })
                        }
                        className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 text-left hover:border-primary-500 hover:bg-primary-50"
                      >
                        <span>
                          <span className="block text-base font-semibold text-slate-900">{p.fullName}</span>
                          <span className="text-xs text-slate-600">
                            <span className="font-mono">{p.medicalRecordNo}</span> · {p.age} th · NIK {p.nik}
                          </span>
                        </span>
                        <span className="text-sm font-medium text-primary-800">Pilih</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-6 text-center text-slate-600">
                  Pasien tidak ditemukan. Silakan daftarkan sebagai pasien baru.
                </p>
              )}
            </div>
            <div className="mt-4 border-t border-slate-200 pt-4">
              <Button
                variant="secondary"
                icon={<UserPlus className="h-4 w-4" aria-hidden />}
                onClick={() => setNewOpen(true)}
              >
                Daftarkan pasien baru
              </Button>
            </div>
          </div>
        )}

        {step >= 2 && patient && (
          <p className="mb-4 rounded-lg bg-slate-100 p-3 text-sm">
            Pasien: <b className="text-slate-900">{patient.fullName}</b>{' '}
            <span className="font-mono text-xs">({patient.medicalRecordNo})</span>
          </p>
        )}

        {step === 2 && (
          <div>
            <p className="mb-2 font-medium text-slate-800">Pilih dokter yang praktik hari ini</p>
            {!boards.data ? (
              <div className="flex justify-center py-8">
                <Spinner />
              </div>
            ) : boards.data.boards.length === 0 ? (
              <p className="py-6 text-center text-slate-600">Tidak ada dokter yang praktik hari ini.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Dokter">
                {boards.data.boards.map((b) => {
                  const disabled = b.remaining <= 0 || !b.isOpen;
                  const sel = scheduleId === b.scheduleId;
                  return (
                    <li key={b.scheduleId}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={sel}
                        disabled={disabled}
                        onClick={() => setScheduleId(b.scheduleId)}
                        className={cn(
                          'w-full rounded-xl border-2 p-4 text-left disabled:cursor-not-allowed disabled:opacity-60',
                          sel
                            ? 'border-primary-700 bg-primary-50'
                            : 'border-slate-200 bg-white hover:border-primary-500',
                        )}
                      >
                        <span className="block text-base font-semibold text-slate-900">
                          {b.doctor.fullName}
                        </span>
                        <span className="block text-sm text-slate-600">Poli {b.doctor.specialty}</span>
                        <span className="mt-2 flex items-center justify-between text-sm">
                          <span className="font-mono text-xs">
                            {b.startTime}–{b.endTime}
                          </span>
                          <span className={cn('font-semibold', disabled ? 'text-danger' : 'text-success')}>
                            {!b.isOpen
                              ? 'Praktik selesai'
                              : b.remaining <= 0
                                ? 'Kuota penuh'
                                : `Sisa kuota ${b.remaining}`}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {step === 3 && board && (
          <div className="space-y-4">
            <div className="rounded-xl border border-primary-200 bg-primary-50 p-4">
              <p className="text-sm text-slate-700">Dokter</p>
              <p className="text-lg font-semibold text-slate-900">{board.doctor.fullName}</p>
              <p className="text-sm text-slate-700">
                Poli {board.doctor.specialty} · {board.startTime}–{board.endTime} · sisa kuota{' '}
                {board.remaining}
              </p>
            </div>
            <TextAreaField
              label="Keluhan awal (opsional)"
              value={complaint}
              onChange={(e) => setComplaint(e.target.value)}
              maxLength={500}
              placeholder="Contoh: demam sejak 2 hari"
            />
            <FormError message={err} />
          </div>
        )}
      </Modal>

      <PatientFormDialog open={newOpen} onOpenChange={setNewOpen} onSaved={pick} />
      <TicketDialog ticket={ticket} onClose={() => setTicket(null)} />
    </>
  );
}
