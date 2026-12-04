import { parseBody, route } from '@/lib/api';
import { patientSchema } from '@/lib/validators';
import { getPatient, updatePatient } from '@/services/patient.service';
export const dynamic = 'force-dynamic';
export const GET = route(['ADMIN', 'RESEPSIONIS', 'DOKTER'], ({ session, ip, params }) =>
    getPatient(params.id, session, ip),
);

export const PATCH = route(['RESEPSIONIS'], async ({ req, session, ip, params }) =>
    updatePatient(params.id, await parseBody(req, patientSchema), session, ip),
);
