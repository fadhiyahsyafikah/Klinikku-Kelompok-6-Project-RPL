import { route } from '@/lib/api';
import { finalizeRecord } from '@/services/record.service';
export const dynamic = 'force-dynamic';
export const POST = route(['DOKTER'], ({ session, ip, params }) => finalizeRecord(params.id, session, ip));
