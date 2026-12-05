import { parseBody, route } from '@/lib/api';
import { scheduleUpdateSchema } from '@/lib/validators';
import { updateSchedule } from '@/services/schedule.service';
export const dynamic = 'force-dynamic';
export const PATCH = route(['ADMIN'], async ({ req, session, ip, params }) =>
  updateSchedule(params.id, await parseBody(req, scheduleUpdateSchema), session, ip),
);
// DELETE = nonaktifkan (soft state), bukan menghapus baris
export const DELETE = route(['ADMIN'], ({ session, ip, params }) =>
  updateSchedule(params.id, { isActive: false }, session, ip),
);
