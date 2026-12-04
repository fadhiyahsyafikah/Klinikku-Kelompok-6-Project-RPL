'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { ToastProvider } from '@/components/ui/toast';
import { ApiError } from '@/lib/client-api';

export function Providers({ children }) {
    const [client] = useState(
        () =>
        new QueryClient({
            defaultOptions: {
            queries: {
                staleTime: 2_000,
                refetchOnWindowFocus: true,
                retry: (n, e) => !(e instanceof ApiError && e.status >= 400 && e.status < 500) && n < 2,
            },
            },
        }),
    );

    return (
        <QueryClientProvider client={client}>
        <ToastProvider>{children}</ToastProvider>
        </QueryClientProvider>
    );
}