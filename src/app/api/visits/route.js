import { pageParams, route } from '@/lib/api';
import { listVisits } from '@/services/visit.service';
export const dynamic = 'force-dynamic';
export const GET = route('ANY', ({ req, session }) => {
    const sp = req.nextUrl.searchParams;
    const { page, size } = pageParams(req);
    const date = (k) => (/^\d{4}-\d{2}-\d{2}$/.test(sp.get(k) ?? '') ? sp.get(k) : undefined);
    return listVisits(
        session,
        {
        patientId: sp.get('patientId') ?? undefined,
        q: sp.get('q') ?? undefined,
        from: date('from'),
        to: date('to'),
        doctorId: sp.get('doctorId') ?? undefined,
        status: sp.get('status') ?? undefined,
        },
        page,
        size,
    );
});
