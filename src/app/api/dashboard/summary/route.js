import { route } from '@/lib/api';
import { summary } from '@/services/dashboard.service';
export const dynamic = 'force-dynamic';
export const GET = route('ANY', ({ session }) => summary(session));
