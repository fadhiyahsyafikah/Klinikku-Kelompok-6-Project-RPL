import { parseBody, route } from '@/lib/api';
import { callNextSchema } from '@/lib/validators';
import { callNext } from '@/services/queue.service';
export const dynamic = 'force-dynamic';
export const POST = route(['DOKTER', 'RESEPSIONIS'], async ({ req, session, ip }) => {
  const { scheduleId } = await parseBody(req, callNextSchema);
  return callNext(session, scheduleId, ip);
});
