'use client';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CheckCircle2, ListOrdered, Megaphone, Stethoscope, Users } from 'lucide-react';
import { api } from '@/lib/client-api';
import { Card, StatusBadge } from '@/components/ui/data';
import { ErrorState, Skeleton } from '@/components/ui/feedback';
import { greeting, fmtDate } from '@/lib/dates';
function Kpi({ icon: Icon, label, value, hint }) {
  return (
    <Card className="flex items-center gap-4">
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary-100 text-primary-800">
        <Icon className="h-7 w-7" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-3xl font-bold text-slate-900">{value}</p>
        <p className="font-medium text-slate-800">{label}</p>
        <p className="text-xs text-slate-600">{hint}</p>
      </div>
    </Card>
  );
}
export function DashboardView({ role, name }) {
  const q = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api('/api/dashboard/summary'),
    refetchInterval: 10_000,
  }); // FR-DSH-05
  const d = q.data;
  const first = name.replace(/^(dr|drg)\.?\s+/i, '').split(/[\s,]/)[0];
  return (
    <div className="space-y-6">
      <div>
        <h1>
          {greeting()}, {role === 'DOKTER' ? `dr. ${first}` : first}
        </h1>
        <p className="mt-1 text-base text-slate-600">
          {d ? `Ringkasan pelayanan hari ini, ${fmtDate(d.date)}.` : 'Memuat ringkasan hari ini…'}
          {role === 'DOKTER' && ' Data di bawah khusus untuk Anda.'}
        </p>
      </div>

      {q.isError ? (
        <Card>
          <ErrorState message="Ringkasan belum dapat dimuat." onRetry={() => q.refetch()} />
        </Card>
      ) : !d ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
          <Skeleton className="h-64" />
        </>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi
              icon={Users}
              label="Pasien hari ini"
              value={d.kpi.totalPatientsToday}
              hint="Total yang mendaftar"
            />
            <Kpi
              icon={ListOrdered}
              label="Antrean aktif"
              value={d.kpi.activeQueue}
              hint="Belum selesai dilayani"
            />
            <Kpi icon={CheckCircle2} label="Pasien selesai" value={d.kpi.done} hint="Sudah diperiksa" />
            {role === 'DOKTER' ? (
              <Kpi
                icon={Stethoscope}
                label="Sisa kuota"
                value={d.kpi.quotaLeft}
                hint="Pasien yang masih bisa didaftar"
              />
            ) : (
              <Kpi
                icon={Stethoscope}
                label="Dokter praktik"
                value={d.kpi.doctorsPracticing}
                hint="Bertugas hari ini"
              />
            )}
          </div>

          <Card>
            <h2 className="mb-4 !text-xl">Antrean aktif per dokter</h2>
            {d.activeByDoctor.length === 0 ? (
              <p className="py-8 text-center text-base text-slate-600">Tidak ada jadwal praktik hari ini.</p>
            ) : (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-primary-50 text-slate-800">
                        {['Dokter', 'Poli', 'Jam', 'Sedang dipanggil', 'Menunggu', 'Terisi'].map((h) => (
                          <th key={h} scope="col" className="px-4 py-3 font-semibold">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {d.activeByDoctor.map((r) => (
                        <tr key={r.scheduleId} className="border-b border-slate-100 last:border-0">
                          <td className="px-4 py-3 font-medium text-slate-900">{r.doctorName}</td>
                          <td className="px-4 py-3">{r.specialty}</td>
                          <td className="px-4 py-3 font-mono text-xs">{r.time}</td>
                          <td className="px-4 py-3">
                            {r.current ? (
                              <span className="inline-flex items-center gap-2">
                                <span className="font-mono text-xl font-bold text-slate-900">
                                  {r.current.number}
                                </span>
                                <StatusBadge status={r.current.status} />
                              </span>
                            ) : (
                              <span className="text-slate-500">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-semibold">{r.waiting}</td>
                          <td className="px-4 py-3">
                            {r.used}/{r.quota}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <ul className="space-y-3 md:hidden">
                  {d.activeByDoctor.map((r) => (
                    <li key={r.scheduleId} className="rounded-xl border border-slate-200 p-4">
                      <p className="font-semibold text-slate-900">{r.doctorName}</p>
                      <p className="text-xs text-slate-600">
                        {r.specialty} · {r.time}
                      </p>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="flex items-center gap-2 text-sm">
                          <Megaphone className="h-4 w-4 text-warning" aria-hidden />{' '}
                          {r.current ? <b className="font-mono text-lg">{r.current.number}</b> : 'Belum ada'}
                        </span>
                        <span className="text-sm">
                          Menunggu <b>{r.waiting}</b> · {r.used}/{r.quota}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>

          <Card>
            <h2 className="mb-1 !text-xl">Kunjungan 7 hari terakhir</h2>
            <p className="mb-4 text-sm text-slate-600">Jumlah pasien yang mendaftar tiap hari.</p>
            <div
              className="h-64 w-full"
              role="img"
              aria-label={
                'Grafik kunjungan: ' +
                d.last7Days.map((x) => `${fmtDate(x.date)} ${x.count} pasien`).join(', ')
              }
            >
              <ResponsiveContainer>
                <BarChart
                  data={d.last7Days.map((x) => ({ ...x, label: x.date.slice(8) + '/' + x.date.slice(5, 7) }))}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#475569', fontSize: 12 }} tickLine={false} />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#475569', fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F0FDFA' }}
                    formatter={(v) => [`${v} pasien`, 'Kunjungan']}
                    labelFormatter={(l) => `Tanggal ${l}`}
                  />
                  <Bar dataKey="count" fill="#0F766E" radius={[6, 6, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
