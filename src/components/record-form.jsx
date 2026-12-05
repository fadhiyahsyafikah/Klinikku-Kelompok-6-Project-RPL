'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Plus, Save, Search } from 'lucide-react';
import { api, ApiError, qs } from '@/lib/client-api';
import { Button } from '@/components/ui/button';
import { Badge, Card, PageHeader, StatusBadge } from '@/components/ui/data';
import { ConfirmDialog } from '@/components/ui/dialog';
import { EmptyState, ErrorState, Skeleton, Spinner } from '@/components/ui/feedback';
import { FormError, TextAreaField, TextField } from '@/components/ui/form';
import { useToast } from '@/components/ui/toast';
import { RecordReadOnly } from '@/components/record-readonly';
import { fmtDate } from '@/lib/dates';
import { recordSchema, validate } from '@/lib/validators';
const VITAL_FIELDS = [
  ['sistolik', 'Sistolik', 'mmHg'],
  ['diastolik', 'Diastolik', 'mmHg'],
  ['suhu', 'Suhu', '°C'],
  ['nadi', 'Nadi', 'x/mnt'],
  ['napas', 'Napas', 'x/mnt'],
  ['spo2', 'SpO₂', '%'],
  ['berat_badan', 'Berat badan', 'kg'],
  ['tinggi_badan', 'Tinggi badan', 'cm'],
];
function useDebounced(v, ms = 300) {
  const [d, setD] = useState(v);
  useEffect(() => {
    const t = setTimeout(() => setD(v), ms);
    return () => clearTimeout(t);
  }, [v, ms]);
  return d;
}
export function RecordFormView({ visitId }) {
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({
    queryKey: ['record', visitId],
    queryFn: () => api(`/api/medical-records?visitId=${visitId}`),
  });
  const history = useQuery({
    queryKey: ['visits', 'hist', q.data?.visit.patient.id],
    enabled: !!q.data,
    queryFn: () => api('/api/visits' + qs({ patientId: q.data.visit.patient.id })),
  });
  const [f, setF] = useState({
    complaint: '',
    treatment: '',
    prescriptionNote: '',
    diagnosisSim: '',
    diagnosisId: null,
    diagnosisLabel: '',
  });
  const [vit, setVit] = useState({});
  const [recordId, setRecordId] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [dxSearch, setDxSearch] = useState('');
  const dq = useDebounced(dxSearch);
  const [medSearch, setMedSearch] = useState('');
  const mq = useDebounced(medSearch);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const d = q.data;
    if (!d || loaded) return;
    const r = d.record;
    setRecordId(r?.id ?? null);
    setF({
      complaint: r?.complaint ?? d.visit.chiefComplaint ?? '',
      treatment: r?.treatment ?? '',
      prescriptionNote: r?.prescriptionNote ?? '',
      diagnosisSim: r?.diagnosisSim ?? '',
      diagnosisId: r?.diagnosisId ?? null,
      diagnosisLabel: r?.diagnosisName ? `${r.diagnosisCode} · ${r.diagnosisName}` : '',
    });
    setVit(Object.fromEntries(Object.entries(r?.vitalSigns ?? {}).map(([k, v]) => [k, String(v)])));
    setLoaded(true);
  }, [q.data, loaded]);
  const dx = useQuery({
    queryKey: ['dx', dq],
    enabled: dq.trim().length >= 2,
    queryFn: () => api('/api/diagnoses' + qs({ q: dq })),
  });
  const suggested = useQuery({
    queryKey: ['dxmeds', f.diagnosisId],
    enabled: !!f.diagnosisId,
    queryFn: () => api(`/api/diagnoses/${f.diagnosisId}/medicines`),
  });
  const meds = useQuery({
    queryKey: ['meds', mq],
    enabled: mq.trim().length >= 2,
    queryFn: () => api('/api/medicines' + qs({ q: mq })),
  });
  const addMed = (m) => {
    const line = `• ${m.name} (${m.form}) — ${m.usualDose}`;
    if (f.prescriptionNote.includes(m.name)) return toast.info('Obat sudah ada di catatan resep');
    setF({ ...f, prescriptionNote: (f.prescriptionNote ? f.prescriptionNote.trimEnd() + '\n' : '') + line });
  };
  const body = () => ({
    complaint: f.complaint,
    vitalSigns: vit,
    diagnosisId: f.diagnosisId,
    diagnosisSim: f.diagnosisSim,
    treatment: f.treatment,
    prescriptionNote: f.prescriptionNote,
  });
  /** Simpan draft; mengembalikan id rekam (atau null bila gagal). */
  async function saveDraft(silent = false) {
    setFormError(null);
    const r = validate(recordSchema, body());
    setErrors(r.errors);
    if (!r.data) {
      setFormError('Periksa kembali isian yang ditandai.');
      return null;
    }
    try {
      let id = recordId;
      if (id) await api(`/api/medical-records/${id}`, { method: 'PATCH', body: body() });
      else {
        const c = await api('/api/medical-records', { method: 'POST', body: { visitId, ...body() } });
        id = c.id;
        setRecordId(id);
      }
      if (!silent) toast.success('Draft tersimpan', 'Anda masih dapat mengubahnya.');
      return id;
    } catch (e) {
      if (e instanceof ApiError) {
        setErrors(e.fields ?? {});
        setFormError(e.message);
      }
      return null;
    }
  }
  async function onDraft() {
    setSaving('draft');
    await saveDraft();
    setSaving(null);
    qc.invalidateQueries({ queryKey: ['record', visitId] });
  }
  async function onFinal() {
    setConfirm(false);
    setSaving('final');
    if (!f.diagnosisId && !f.diagnosisSim.trim()) {
      setErrors({ diagnosisSim: 'Diagnosis wajib diisi sebelum difinalkan' });
      setFormError('Isi diagnosis terlebih dahulu.');
      setSaving(null);
      return;
    }
    const id = await saveDraft(true);
    if (id) {
      try {
        await api(`/api/medical-records/${id}/finalize`, { method: 'POST' });
        toast.success('Rekam difinalkan', 'Antrean pasien otomatis ditandai selesai.');
        qc.invalidateQueries({ queryKey: ['boards'] });
        qc.invalidateQueries({ queryKey: ['dashboard'] });
        router.push('/dokter/queue');
        return;
      } catch (e) {
        setFormError(e.message);
      }
    }
    setSaving(null);
  }
  const back = (
    <Link
      href="/dokter/queue"
      className="mb-3 inline-flex min-h-[44px] items-center gap-2 font-medium text-primary-800 hover:underline"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden /> Kembali ke antrean
    </Link>
  );
  if (q.isError)
    return (
      <>
        {back}
        <Card>
          <ErrorState message={q.error.message} onRetry={() => q.refetch()} />
        </Card>
      </>
    );
  if (!q.data)
    return (
      <>
        {back}
        <Skeleton className="h-96" />
      </>
    );
  const { visit, record, canEdit } = q.data;
  const summary = (
    <Card className="lg:sticky lg:top-24">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Pasien</p>
      <h2 className="!text-xl">{visit.patient.fullName}</h2>
      <p className="text-sm text-slate-700">
        <span className="font-mono">{visit.patient.medicalRecordNo}</span>
        <br />
        {visit.patient.age} tahun · {visit.patient.gender === 'L' ? 'Laki-laki' : 'Perempuan'}
      </p>
      <dl className="mt-4 space-y-2 text-sm">
        <div>
          <dt className="text-xs text-slate-600">Antrean</dt>
          <dd className="flex items-center gap-2">
            <span className="font-mono text-2xl font-bold text-slate-900">{visit.queueNumber}</span>
            <StatusBadge status={visit.queueStatus} />
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-600">Tanggal</dt>
          <dd className="font-medium">{fmtDate(visit.date)}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-600">Keluhan awal (pendaftaran)</dt>
          <dd className="font-medium">{visit.chiefComplaint ?? '-'}</dd>
        </div>
      </dl>
      <hr className="my-4 border-slate-200" />
      <h3 className="mb-2 !text-sm">Kunjungan sebelumnya</h3>
      {!history.data ? (
        <Spinner className="h-4 w-4" />
      ) : (
        (() => {
          const prev = history.data.items.filter((x) => x.id !== visit.id).slice(0, 4);
          return prev.length ? (
            <ul className="space-y-1 text-sm">
              {prev.map((x) => (
                <li key={x.id} className="flex justify-between gap-2">
                  <span>{fmtDate(x.date)}</span>
                  <span className="truncate text-slate-600">{x.doctorName}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-600">Belum ada.</p>
          );
        })()
      )}
    </Card>
  );
  if (!canEdit) {
    return (
      <>
        {back}
        <PageHeader
          title="Rekam Pelayanan"
          description={
            record?.status === 'FINAL'
              ? 'Rekam ini sudah final dan terkunci.'
              : 'Rekam hanya dapat diisi saat pasien berstatus Sedang diperiksa.'
          }
        />
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          {summary}
          <Card>
            {record ? (
              <RecordReadOnly record={record} visitId={visitId} canAddendum />
            ) : (
              <EmptyState
                title="Rekam belum bisa diisi"
                description="Pastikan pasien sudah ditandai hadir (Sedang diperiksa) pada halaman antrean."
                action={
                  <Link
                    href="/dokter/queue"
                    className="inline-flex min-h-[44px] items-center rounded-lg bg-primary-700 px-4 font-medium text-white"
                  >
                    Ke halaman antrean
                  </Link>
                }
              />
            )}
          </Card>
        </div>
      </>
    );
  }
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <>
      {back}
      <PageHeader
        title="Rekam Pelayanan"
        description="Isi hasil pemeriksaan. Simpan sebagai draft bila belum selesai, atau finalkan untuk menyelesaikan antrean."
        actions={<Badge tone="warning">{recordId ? 'Draft tersimpan' : 'Belum disimpan'}</Badge>}
      />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        {summary}
        <form onSubmit={(e) => e.preventDefault()} noValidate className="space-y-6">
          <FormError message={formError} />
          <Card className="space-y-4">
            <h3>1. Keluhan</h3>
            <TextAreaField
              label="Keluhan pasien"
              value={f.complaint}
              onChange={set('complaint')}
              error={errors.complaint}
              maxLength={2000}
            />
          </Card>

          <Card className="space-y-4">
            <h3>2. Tanda vital</h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {VITAL_FIELDS.map(([k, l, u]) => (
                <TextField
                  key={k}
                  label={`${l} (${u})`}
                  type="text"
                  inputMode="decimal"
                  value={vit[k] ?? ''}
                  onChange={(e) => setVit({ ...vit, [k]: e.target.value })}
                  error={errors[`vitalSigns.${k}`]}
                />
              ))}
            </div>
          </Card>

          <Card className="space-y-4">
            <h3>3. Diagnosis</h3>
            {f.diagnosisId ? (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-primary-200 bg-primary-50 p-3">
                <span className="font-medium text-slate-900">{f.diagnosisLabel}</span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setF({ ...f, diagnosisId: null, diagnosisLabel: '' })}
                >
                  Ganti
                </Button>
              </div>
            ) : (
              <div>
                <label htmlFor="dx" className="mb-1.5 block text-sm font-medium text-slate-800">
                  Cari diagnosis (nama atau kode ICD-10)
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500"
                    aria-hidden
                  />
                  <input
                    id="dx"
                    value={dxSearch}
                    onChange={(e) => setDxSearch(e.target.value)}
                    placeholder="Contoh: hipertensi, J06, diare…"
                    className="block min-h-[48px] w-full rounded-lg border border-slate-300 pl-10 pr-3"
                    autoComplete="off"
                  />
                </div>
                {dq.trim().length >= 2 && (
                  <ul className="mt-2 max-h-56 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
                    {dx.isFetching ? (
                      <li className="p-3">
                        <Spinner className="h-4 w-4" />
                      </li>
                    ) : dx.data?.length ? (
                      dx.data.map((d) => (
                        <li key={d.id}>
                          <button
                            type="button"
                            className="flex min-h-[48px] w-full items-center gap-3 px-3 text-left hover:bg-primary-50"
                            onClick={() => {
                              setF({
                                ...f,
                                diagnosisId: d.id,
                                diagnosisLabel: `${d.code} · ${d.name}`,
                                diagnosisSim: f.diagnosisSim || d.name,
                              });
                              setDxSearch('');
                            }}
                          >
                            <span className="w-14 shrink-0 font-mono text-xs font-bold text-primary-800">
                              {d.code}
                            </span>
                            <span>{d.name}</span>
                          </button>
                        </li>
                      ))
                    ) : (
                      <li className="p-3 text-slate-600">
                        Tidak ditemukan. Anda dapat menulis diagnosis secara bebas di bawah.
                      </li>
                    )}
                  </ul>
                )}
              </div>
            )}
            <TextAreaField
              label="Catatan diagnosis"
              required
              hint="Boleh ditulis bebas atau ditambahkan pada diagnosis terpilih."
              value={f.diagnosisSim}
              onChange={set('diagnosisSim')}
              error={errors.diagnosisSim}
              maxLength={1000}
            />
          </Card>

          <Card className="space-y-4">
            <h3>4. Tindakan</h3>
            <TextAreaField
              label="Tindakan / anjuran"
              value={f.treatment}
              onChange={set('treatment')}
              error={errors.treatment}
              maxLength={2000}
            />
          </Card>

          <Card className="space-y-4">
            <h3>5. Catatan resep</h3>
            {f.diagnosisId && (
              <div>
                <p className="mb-2 text-sm font-medium text-slate-800">
                  Obat yang lazim untuk diagnosis ini{' '}
                  <span className="font-normal text-slate-600">(ketuk untuk menambahkan)</span>
                </p>
                {suggested.isLoading ? (
                  <Spinner className="h-4 w-4" />
                ) : suggested.data?.length ? (
                  <div className="flex flex-wrap gap-2">
                    {suggested.data.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => addMed(m)}
                        title={`${m.category} — ${m.usualDose}`}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-primary-300 bg-primary-50 px-3 text-sm font-medium text-primary-900 hover:bg-primary-100"
                      >
                        <Plus className="h-4 w-4" aria-hidden /> {m.name}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-600">Tidak ada saran obat untuk diagnosis ini.</p>
                )}
              </div>
            )}
            <div>
              <label htmlFor="med" className="mb-1.5 block text-sm font-medium text-slate-800">
                Cari obat lain
              </label>
              <input
                id="med"
                value={medSearch}
                onChange={(e) => setMedSearch(e.target.value)}
                placeholder="Ketik nama obat atau golongan…"
                className="block min-h-[44px] w-full rounded-lg border border-slate-300 px-3"
                autoComplete="off"
              />
              {mq.trim().length >= 2 && (
                <ul className="mt-2 max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
                  {meds.data?.map((m) => (
                    <li key={m.id}>
                      <button
                        type="button"
                        onClick={() => {
                          addMed(m);
                          setMedSearch('');
                        }}
                        className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3 text-left hover:bg-primary-50"
                      >
                        <span>{m.name}</span>
                        <span className="text-xs text-slate-600">{m.category}</span>
                      </button>
                    </li>
                  ))}
                  {meds.data?.length === 0 && <li className="p-3 text-slate-600">Tidak ditemukan.</li>}
                </ul>
              )}
            </div>
            <TextAreaField
              label="Catatan resep"
              rows={6}
              hint="Dosis pada saran bersifat referensi simulasi; sesuaikan dengan kondisi pasien."
              value={f.prescriptionNote}
              onChange={set('prescriptionNote')}
              error={errors.prescriptionNote}
              maxLength={3000}
            />
          </Card>

          <div className="sticky bottom-0 -mx-4 flex flex-col-reverse gap-2 border-t border-slate-200 bg-white/95 p-4 backdrop-blur sm:mx-0 sm:flex-row sm:justify-end sm:rounded-xl sm:border">
            <Button
              variant="secondary"
              size="lg"
              loading={saving === 'draft'}
              disabled={!!saving}
              icon={<Save className="h-5 w-5" aria-hidden />}
              onClick={onDraft}
            >
              Simpan Draft
            </Button>
            <Button
              size="lg"
              loading={saving === 'final'}
              disabled={!!saving}
              icon={<CheckCircle2 className="h-5 w-5" aria-hidden />}
              onClick={() => setConfirm(true)}
            >
              Finalkan
            </Button>
          </div>
        </form>
      </div>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Finalkan rekam pelayanan?"
        confirmLabel="Ya, finalkan"
        onConfirm={onFinal}
        message={`Setelah difinalkan, rekam ${visit.patient.fullName} terkunci dan tidak dapat diubah (koreksi lewat catatan tambahan). Antrean nomor ${visit.queueNumber} akan otomatis selesai.`}
      />
    </>
  );
}
