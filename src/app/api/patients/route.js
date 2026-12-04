import { pageParams, parseBody, route } from '@/lib/api';
import { patientSchema } from '@/lib/validators';
import { createPatient, searchPatients } from '@/services/patient.service';
export const dynamic = 'force-dynamic';
export const GET = route(['ADMIN', 'RESEPSIONIS', 'DOKTER'], ({ req, session }) => {
    const { page, size } = pageParams(req);
    return searchPatients(session, req.nextUrl.searchParams.get('q') ?? undefined, page, size);
});

export const POST = route(['RESEPSIONIS'], async ({ req, session, ip }) =>
    createPatient(await parseBody(req, patientSchema), session, ip),
);
