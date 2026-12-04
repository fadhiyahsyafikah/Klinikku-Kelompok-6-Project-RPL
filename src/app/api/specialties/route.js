import { parseBody, route } from '@/lib/api';
import { specialtySchema } from '@/lib/validators';
import { createSpecialty, listSpecialties } from '@/services/doctor.service';
export const dynamic = 'force-dynamic';
export const GET = route('ANY', () => listSpecialties());
export const POST = route(['ADMIN'], async ({ req, session, ip }) =>
    createSpecialty(await parseBody(req, specialtySchema), session, ip),
);
