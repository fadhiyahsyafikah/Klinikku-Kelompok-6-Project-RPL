'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileText, ShieldAlert, X } from 'lucide-react';
import { api, qs } from '@/lib/client-api';
import { Badge, Card, DataTable, PageHeader, Pagination, StatusBadge } from '@/components/ui/data';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/dialog';
import { Spinner, ErrorState } from '@/components/ui/feedback';
import { SelectField, TextField } from '@/components/ui/form';
import { RecordReadOnly } from '@/components/record-readonly';
import { PAGE_SIZE, QUEUE_STATUS_LABEL } from '@/lib/constants';
import { fmtDate } from '@/lib/dates';
function VisitDetail({ id, role, onClose }) {
  const q = useQuery({ queryKey: ['visit', id], enabled: !!id, queryFn: () => api(`/api/visits/${id}`) });
  const d = q.data;
  return (
    <Modal
      open={!!id}
      onOpenChange={(o) => !o && onClose()}
      size="lg"
      title="Detail Kunjungan"
      footer={<Button onClick={onClose}>Tutup</Button>}
    >
      {q.isError ? (
        <ErrorState message={q.error.message} onRetry={() => q.refetch()} />
      ) : !d ? (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-xl bg-primary-50 p-4">
            <p className="text-lg font-semibold text-slate-900">{d.visit.patient.fullName}</p>
            <p className="text-sm text-slate-700">
              <span className="font-mono">{d.visit.patient.medicalRecordNo}</span> · {d.visit.patient.age} th
              · {d.visit.patient.gender === 'L' ? 'Laki-laki' : 'Perempuan'}
            </p>
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            {[
              ['Tanggal', fmtDate(d.visit.date)],
              ['Nomor antrean', String(d.visit.queueNumber)],
              ['Dokter', d.visit.doctorName],
              ['Poli', d.visit.specialty],
              ['Keluhan awal', d.visit.chiefComplaint ?? '-'],
              ['Didaftarkan oleh', d.registeredBy],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs font-medium text-slate-600">{k}</dt>
                <dd className="text-base font-medium text-slate-900">{v}</dd>
              </div>
            ))}
            <div>
              <dt className="text-xs font-medium text-slate-600">Status</dt>
              <dd>
                <StatusBadge status={d.visit.queueStatus} />
              </dd>
            </div>
          </dl>
          <hr className="border-slate-200" />
          <h3 className="!text-base">Rekam pelayanan</h3>
          {d.recordHidden ? (
            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-slate-700">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" aria-hidden />
              <p>
                {role === 'RESEPSIONIS'
                  ? 'Isi rekam pelayanan hanya dapat dilihat oleh dokter pemeriksa.'
                  : 'Rekam ini milik dokter lain, sehingga isinya tidak ditampilkan.'}
              </p>
            </div>
          ) : d.record ? (
            <RecordReadOnly record={d.record} visitId={d.visit.id} canAddendum={d.ownVisit} />
          ) : (
            <p className="rounded-lg bg-slate-50 p-4 text-slate-600">
              Belum ada rekam pelayanan untuk kunjungan ini.
            </p>
          )}
          {role === 'DOKTER' && d.ownVisit && d.visit.queueStatus === 'SEDANG_DIPERIKSA' && (
            <Link
              href={`/dokter/records/${d.visit.id}`}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-primary-700 px-4 font-medium text-white hover:bg-primary-600"
            >
              <FileText className="h-4 w-4" aria-hidden /> Isi / lanjutkan rekam
            </Link>
          )}
        </div>
      )}
    </Modal>
  );
}
export function VisitsView({ role }) {
  const sp = useSearchParams();
  const patientId = sp.get('patientId') ?? '';
  const patientName = sp.get('nama') ?? '';
  const [f, setF] = useState({ q: '', from: '', to: '', doctorId: '', status: '' });
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);
  const set = (k) => (e) => {
    setF({ ...f, [k]: e.target.value });
    setPage(1);
  };
  const docs = useQuery({
    queryKey: ['doctors', 'all'],
    enabled: role !== 'DOKTER',
    queryFn: () => api('/api/doctors'),
  });
  const res = useQuery({
    queryKey: ['visits', f, patientId, page],
    queryFn: () => api('/api/visits' + qs({ ...f, patientId, page })),
    placeholderData: (p) => p,
  });
  return (
    <>
      <PageHeader
        title={role === 'DOKTER' ? 'Riwayat Pasien' : 'Riwayat Kunjungan'}
        description={
          role === 'RESEPSIONIS'
            ? 'Data administratif kunjungan. Isi rekam pelayanan tidak ditampilkan.'
            : role === 'DOKTER'
              ? 'Kunjungan pasien yang pernah atau sedang Anda tangani.'
              : 'Seluruh kunjungan pasien klinik.'
        }
      />
      <Card>
        {patientId && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-lg bg-primary-50 p-3">
            <span>
              Menampilkan riwayat: <b className="text-slate-900">{patientName || 'pasien terpilih'}</b>
            </span>
            <Link
              href="/visits"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-3 font-medium text-primary-800 hover:bg-primary-100"
            >
              <X className="h-4 w-4" aria-hidden /> Hapus filter
            </Link>
          </div>
        )}
        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <TextField
            label="Cari pasien"
            type="search"
            value={f.q}
            onChange={set('q')}
            placeholder="Nama atau No. RM"
            className="lg:col-span-1"
          />
          <TextField label="Dari tanggal" type="date" value={f.from} onChange={set('from')} />
          <TextField label="Sampai tanggal" type="date" value={f.to} onChange={set('to')} />
          {role !== 'DOKTER' && (
            <SelectField label="Dokter" value={f.doctorId} onChange={set('doctorId')}>
              <option value="">Semua dokter</option>
              {docs.data?.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.fullName}
                </option>
              ))}
            </SelectField>
          )}
          <SelectField label="Status" value={f.status} onChange={set('status')}>
            <option value="">Semua status</option>
            {Object.keys(QUEUE_STATUS_LABEL).map((s) => (
              <option key={s} value={s}>
                {QUEUE_STATUS_LABEL[s]}
              </option>
            ))}
          </SelectField>
        </div>
        <DataTable
          rows={res.data?.items}
          loading={res.isLoading}
          error={res.isError ? res.error.message : null}
          onRetry={() => res.refetch()}
          rowKey={(r) => r.id}
          onRowClick={(r) => setOpenId(r.id)}
          empty={{
            title: 'Belum ada kunjungan',
            description: 'Ubah filter atau rentang tanggal untuk melihat data lain.',
          }}
          columns={[
            {
              header: 'Tanggal',
              primary: true,
              cell: (r) => <span className="whitespace-nowrap font-semibold">{fmtDate(r.date)}</span>,
            },
            { header: 'No.', cell: (r) => <span className="font-mono font-bold">{r.queueNumber}</span> },
            {
              header: 'Pasien',
              cell: (r) => (
                <span>
                  <span className="block font-medium text-slate-900">{r.patient.fullName}</span>
                  <span className="font-mono text-xs text-slate-600">{r.patient.medicalRecordNo}</span>
                </span>
              ),
            },
            {
              header: 'Dokter',
              cell: (r) => (
                <span>
                  <span className="block">{r.doctorName}</span>
                  <span className="text-xs text-slate-600">{r.specialty}</span>
                </span>
              ),
            },
            { header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
            {
              header: 'Rekam',
              hideOnMobile: role === 'RESEPSIONIS',
              cell: (r) =>
                r.recordStatus ? (
                  <Badge tone={r.recordStatus === 'FINAL' ? 'success' : 'warning'}>
                    {r.recordStatus === 'FINAL' ? 'Final' : 'Draft'}
                  </Badge>
                ) : (
                  <span className="text-slate-400">—</span>
                ),
            },
          ]}
        />
        <Pagination page={page} size={PAGE_SIZE} total={res.data?.total ?? 0} onPage={setPage} />
        <p className="mt-3 text-xs text-slate-600">Klik baris untuk melihat detail kunjungan.</p>
      </Card>
      <VisitDetail id={openId} role={role} onClose={() => setOpenId(null)} />
    </>
  );
}
