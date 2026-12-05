import { AppError, ok, parseBody, route } from '@/lib/api';
import { recordCreateSchema } from '@/lib/validators';
import { createRecord, getByVisit } from '@/services/record.service';
export const dynamic = 'force-dynamic';
export const GET = route(['DOKTER', 'ADMIN'], ({ req, session, ip }) => {
  const visitId = req.nextUrl.searchParams.get('visitId');
  if (!visitId) throw new AppError(400, 'VALIDATION_ERROR', 'visitId wajib diisi.');
  return getByVisit(visitId, session, ip);
});
export const POST = route(['DOKTER'], async ({ req, session, ip }) => {
  const { visitId, ...rest } = await parseBody(req, recordCreateSchema);
  return ok(await createRecord(visitId, rest, session, ip), 201);
});
