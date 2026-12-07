import { DashboardView } from '@/components/dashboard-view';
import { getSession } from '@/lib/auth';
export const metadata = { title: 'Dashboard' };
export const dynamic = 'force-dynamic';
export default async function Page() {
  const s = await getSession();
  return <DashboardView role={s.role} name={s.name} />;
}
