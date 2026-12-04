'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import * as D from '@radix-ui/react-dialog';
import { LogOut, Menu, PanelLeftClose, PanelLeftOpen, X, HeartPulse } from 'lucide-react';
import { NAV } from './nav';
import { Badge } from '@/components/ui/data';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/client-api';
import { ROLE_LABEL } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/ui/toast';

const APP = process.env.NEXT_PUBLIC_APP_NAME || 'KlinikKu';

function Brand({ collapsed }) {
    return (
        <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-700 text-white">
            <HeartPulse className="h-6 w-6" aria-hidden />
        </span>
        {!collapsed && <span className="text-xl font-bold text-primary-900">{APP}</span>}
        </div>
    );
}

function NavList({ role, collapsed, onNavigate }) {
    const path = usePathname();
    return (
        <nav aria-label="Menu utama" className="flex-1 space-y-1 overflow-y-auto p-3">
        {NAV[role].map((i) => {
            const active = path === i.href || path.startsWith(i.href + '/');
            const Icon = i.icon;
            return (
            <Link
                key={i.href}
                href={i.href}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                title={collapsed ? i.label : undefined}
                className={cn(
                'relative flex min-h-[48px] items-center gap-3 rounded-lg px-3 text-[0.95rem] font-medium',
                active
                    ? 'bg-primary-100 text-primary-800 before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-primary-700'
                    : 'text-slate-700 hover:bg-slate-100',
                )}
            >
                <Icon className="h-5 w-5 shrink-0" aria-hidden />
                {!collapsed && <span className="flex-1">{i.label}</span>}
                {!collapsed && i.hint && (
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                    {i.hint}
                </span>
                )}
            </Link>
            );
        })}
        </nav>
    );
}

export function AppShell({ user, children }) {
    const [drawer, setDrawer] = useState(false);
    const [collapsed, setCollapsed] = useState(false);
    const [busy, setBusy] = useState(false);
    const router = useRouter();
    const toast = useToast();

    async function logout() {
        setBusy(true);
        try {
        await api('/api/auth/logout', { method: 'POST' });
        } catch {
        /* tetap keluar */
        }
        router.replace('/login');
        router.refresh();
        toast.info('Anda telah keluar', 'Sampai jumpa lagi.');
    }

    return (
        <div className="min-h-screen">
        {/* Sidebar tetap mulai lg */}
        <aside
            className={cn(
            'no-print fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-slate-200 bg-white lg:flex',
            collapsed ? 'w-[72px]' : 'w-64',
            )}
        >
            <Brand collapsed={collapsed} />
            <NavList role={user.role} collapsed={collapsed} />
            <div className="border-t border-slate-200 p-3">
            <button
                onClick={() => setCollapsed((c) => !c)}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 text-slate-600 hover:bg-slate-100"
                aria-label={collapsed ? 'Perluas menu' : 'Ciutkan menu'}
            >
                {collapsed ? (
                <PanelLeftOpen className="h-5 w-5" aria-hidden />
                ) : (
                <>
                    <PanelLeftClose className="h-5 w-5" aria-hidden /> <span>Ciutkan menu</span>
                </>
                )}
            </button>
            </div>
        </aside>

        {/* Drawer ponsel/tablet */}
        <D.Root open={drawer} onOpenChange={setDrawer}>
            <D.Portal>
            <D.Overlay className="no-print fixed inset-0 z-40 bg-slate-900/50 lg:hidden" />
            <D.Content className="no-print fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl lg:hidden">
                <D.Title className="sr-only">Menu navigasi</D.Title>
                <D.Description className="sr-only">Daftar menu aplikasi</D.Description>
                <div className="flex items-center justify-between">
                <Brand />
                <D.Close
                    aria-label="Tutup menu"
                    className="mr-3 flex h-10 w-10 items-center justify-center rounded-lg hover:bg-slate-100"
                >
                    <X className="h-5 w-5" aria-hidden />
                </D.Close>
                </div>
                <NavList role={user.role} onNavigate={() => setDrawer(false)} />
            </D.Content>
            </D.Portal>
        </D.Root>

        <div className={cn('flex min-h-screen flex-col', collapsed ? 'lg:pl-[72px]' : 'lg:pl-64')}>
            <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-slate-200 bg-white/95 px-3 backdrop-blur sm:gap-3 sm:px-6">
            <button
                onClick={() => setDrawer(true)}
                aria-label="Buka menu"
                className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-slate-100 lg:hidden"
            >
                <Menu className="h-6 w-6" aria-hidden />
            </button>
            <div className="flex-1" />
            <div className="flex items-center gap-2 sm:gap-3">
                <div className="hidden min-w-0 leading-tight sm:block">
                <p className="max-w-[180px] truncate text-sm font-semibold text-slate-900">{user.name}</p>
                <Badge tone="primary" className="mt-0.5">
                    {ROLE_LABEL[user.role]}
                </Badge>
                </div>
                <Button
                variant="secondary"
                size="sm"
                onClick={logout}
                loading={busy}
                icon={<LogOut className="h-4 w-4" aria-hidden />}
                >
                <span className="hidden sm:inline">Keluar</span>
                <span className="sr-only sm:hidden">Keluar</span>
                </Button>
            </div>
            </header>
            <main id="konten" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
            {children}
            </main>
            <footer className="no-print px-6 pb-6 text-center text-xs text-slate-500">
            {APP} · Data pada aplikasi ini adalah data simulasi (sintetis).
            </footer>
        </div>
        </div>
    );
}