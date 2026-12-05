import { AppError, route } from '@/lib/api';
import { medicinesForDiagnosis } from '@/services/reference.service';
export const dynamic = 'force-dynamic';
export const GET = route(['DOKTER', 'ADMIN'], ({ params }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id)) throw new AppError(400, 'BAD_REQUEST', 'ID diagnosis tidak valid.');
  return medicinesForDiagnosis(id);
});
