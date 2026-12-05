import { ok, parseBody, route } from '@/lib/api';
import { queueCreateSchema } from '@/lib/validators';
import { createTicket, getBoards } from '@/services/queue.service';
import { todayStr } from '@/lib/dates';
export const dynamic = 'force-dynamic';
export const GET = route('ANY', ({ req, session }) => {
  const sp = req.nextUrl.searchParams;
  const date = sp.get('date');
  return getBoards(
    session,
    date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayStr(),
    sp.get('scheduleId') ?? undefined,
  );
});
export const POST = route(['RESEPSIONIS'], async ({ req, session, ip }) => {
  const data = await createTicket(await parseBody(req, queueCreateSchema), session, ip);
  return ok(data, 201);
});
