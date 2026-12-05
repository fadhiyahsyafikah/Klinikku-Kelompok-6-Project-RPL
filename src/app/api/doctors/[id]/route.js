import { parseBody, route } from '@/lib/api';
import { doctorUpdateSchema } from '@/lib/validators';
import { updateDoctor } from '@/services/doctor.service';
export const dynamic = 'force-dynamic';
export const PATCH = route(['ADMIN'], async ({ req, session, ip, params }) =>
  updateDoctor(params.id, await parseBody(req, doctorUpdateSchema), session, ip),
);
