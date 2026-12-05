import { parseBody, route } from '@/lib/api';
import { doctorCreateSchema } from '@/lib/validators';
import { createDoctor, listDoctors } from '@/services/doctor.service';
export const dynamic = 'force-dynamic';
export const GET = route('ANY', ({ req, session }) => {
  const sp = req.nextUrl.searchParams;
  const status = sp.get('status');
  return listDoctors(session, {
    q: sp.get('q') ?? undefined,
    specialtyId: sp.get('specialtyId') ? Number(sp.get('specialtyId')) : undefined,
    status: status === 'aktif' || status === 'nonaktif' ? status : undefined,
  });
});
export const POST = route(['ADMIN'], async ({ req, session, ip }) =>
  createDoctor(await parseBody(req, doctorCreateSchema), session, ip),
);
