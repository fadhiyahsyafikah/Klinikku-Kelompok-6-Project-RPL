import { redirect } from 'next/navigation';
import { AppShell } from '@/components/layout/app-shell';
import { getSession } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export default async function AppLayout({ children }) {
    const session = await getSession();
    if (!session) redirect('/login?expired=1');
    return (
        <AppShell user={{ name: session.name, role: session.role, username: session.username }}>
        {children}
        </AppShell>
    );
}
