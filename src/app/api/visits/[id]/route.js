import { route } from '@/lib/api';
import { getVisit } from '@/services/visit.service';
export const dynamic = 'force-dynamic';
export const GET = route('ANY', ({ session, ip, params }) => getVisit(params.id, session, ip));
