import { Suspense } from 'react';
import { VisitsView } from '@/components/visits-view';
import { getSession } from '@/lib/auth';
export const metadata = { title: 'Riwayat Kunjungan' };
export const dynamic = 'force-dynamic';
export default async function Page() {
  const s = await getSession();
  return (
    <Suspense>
      <VisitsView role={s.role} />
    </Suspense>
  );
}
