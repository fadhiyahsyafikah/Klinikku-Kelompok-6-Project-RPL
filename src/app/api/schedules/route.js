import { parseBody, route } from '@/lib/api';
import { scheduleSchema } from '@/lib/validators';
import { createSchedule, listSchedules } from '@/services/schedule.service';
export const dynamic = 'force-dynamic';
export const GET = route('ANY', ({ req, session }) => {
  const sp = req.nextUrl.searchParams;
  return listSchedules(session, {
    doctorId: sp.get('doctorId') ?? undefined,
    dayOfWeek: sp.get('dayOfWeek') ? Number(sp.get('dayOfWeek')) : undefined,
    includeInactive: sp.get('includeInactive') === '1',
  });
});
export const POST = route(['ADMIN'], async ({ req, session, ip }) =>
  createSchedule(await parseBody(req, scheduleSchema), session, ip),
);
