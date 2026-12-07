'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { History, ListPlus, Pencil, Plus, Search } from 'lucide-react';
import { api, qs } from '@/lib/client-api';
import { Card, DataTable, PageHeader, Pagination } from '@/components/ui/data';
import { Button, IconButton } from '@/components/ui/button';
import { PatientFormDialog } from '@/components/forms/patient-form-dialog';
import { CreateQueueDialog } from '@/components/queue/create-queue-dialog';
import { PAGE_SIZE } from '@/lib/constants';
/** Pencarian cepat (debounce 300 ms) di atas halaman; NIK dimasking di daftar. */
export function PatientsView({ canEdit }) {
  const [q, setQ] = useState('');
  const [dq, setDq] = useState('');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState({ open: false });
  const [queuePatient, setQueuePatient] = useState(null);
  const [queueOpen, setQueueOpen] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => {
      setDq(q);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);
  const res = useQuery({
    queryKey: ['patients', dq, page],
    queryFn: () => api('/api/patients' + qs({ q: dq, page })),
    placeholderData: (p) => p,
  });
  return (
    <>
      <PageHeader
        title="Pasien"
        description={
          canEdit ? 'Cari pasien lama atau daftarkan pasien baru.' : 'Daftar pasien (hanya lihat).'
        }
        actions={
          canEdit && (
            <Button
              size="lg"
              icon={<Plus className="h-5 w-5" aria-hidden />}
              onClick={() => setForm({ open: true, id: null })}
            >
              Pasien Baru
            </Button>
          )
        }
      />
      <Card>
        <div className="relative mb-5">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500"
            aria-hidden
          />
          <input
            type="search"
            aria-label="Cari pasien"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoFocus
            placeholder="Cari berdasarkan nama, No. RM, atau NIK…"
            className="block min-h-[56px] w-full rounded-xl border border-slate-300 bg-white pl-12 pr-4 text-base"
          />
        </div>
        <DataTable
          rows={res.data?.items}
          loading={res.isLoading}
          error={res.isError ? res.error.message : null}
          onRetry={() => res.refetch()}
          rowKey={(r) => r.id}
          empty={{
            title: dq ? 'Pasien tidak ditemukan' : 'Belum ada pasien',
            description: dq ? 'Periksa ejaan atau coba kata kunci lain.' : undefined,
            action: canEdit ? (
              <Button
                onClick={() => setForm({ open: true, id: null })}
                icon={<Plus className="h-4 w-4" aria-hidden />}
              >
                Daftarkan pasien baru
              </Button>
            ) : undefined,
          }}
          columns={[
            {
              header: 'Nama',
              primary: true,
              cell: (r) => <span className="font-semibold text-slate-900">{r.fullName}</span>,
            },
            { header: 'No. RM', cell: (r) => <span className="font-mono text-xs">{r.medicalRecordNo}</span> },
            { header: 'Umur', cell: (r) => `${r.age} th` },
            {
              header: 'Jenis kelamin',
              mobileLabel: 'JK',
              cell: (r) => (r.gender === 'L' ? 'Laki-laki' : 'Perempuan'),
            },
            { header: 'NIK', cell: (r) => <span className="font-mono text-xs">{r.nik}</span> },
            { header: 'Telepon', hideOnMobile: true, cell: (r) => r.phone ?? '-' },
            {
              header: 'Aksi',
              mobileLabel: ' ',
              className: 'text-right',
              cell: (r) => (
                <span className="inline-flex items-center justify-end gap-1">
                  {canEdit && (
                    <Button
                      size="sm"
                      icon={<ListPlus className="h-4 w-4" aria-hidden />}
                      onClick={() => {
                        setQueuePatient({
                          id: r.id,
                          medicalRecordNo: r.medicalRecordNo,
                          fullName: r.fullName,
                          age: r.age,
                          gender: r.gender,
                        });
                        setQueueOpen(true);
                      }}
                    >
                      Buat antrean
                    </Button>
                  )}
                  {canEdit && (
                    <IconButton
                      label={`Ubah data ${r.fullName}`}
                      onClick={() => setForm({ open: true, id: r.id })}
                    >
                      <Pencil className="h-5 w-5" aria-hidden />
                    </IconButton>
                  )}
                  <Link
                    href={`/visits?patientId=${r.id}&nama=${encodeURIComponent(r.fullName)}`}
                    aria-label={`Riwayat kunjungan ${r.fullName}`}
                    title="Riwayat kunjungan"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                  >
                    <History className="h-5 w-5" aria-hidden />
                  </Link>
                </span>
              ),
            },
          ]}
        />
        <Pagination page={page} size={PAGE_SIZE} total={res.data?.total ?? 0} onPage={setPage} />
        <p className="mt-4 text-xs text-slate-600">
          Demi privasi, NIK ditampilkan sebagian. Data lengkap hanya terlihat pada form ubah data.
        </p>
      </Card>
      {canEdit && (
        <PatientFormDialog
          open={form.open}
          onOpenChange={(o) => setForm((f) => ({ ...f, open: o }))}
          patientId={form.id}
          onSaved={(p) => {
            if (!form.id) {
              setQueuePatient(p);
              setQueueOpen(true);
            }
          }}
        />
      )}
      {canEdit && (
        <CreateQueueDialog open={queueOpen} onOpenChange={setQueueOpen} initialPatient={queuePatient} />
      )}
    </>
  );
}
