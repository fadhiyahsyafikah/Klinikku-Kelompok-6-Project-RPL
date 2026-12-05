import { AppError, route } from '@/lib/api';
import { changeStatus } from '@/services/queue.service';
export const dynamic = 'force-dynamic';
export const POST = route(['DOKTER', 'RESEPSIONIS'], ({ session, ip, params }) => {
  if (!['attend', 'skip', 'cancel'].includes(params.action))
    throw new AppError(404, 'NOT_FOUND', 'Aksi tidak dikenal.');
  return changeStatus(params.id, params.action, session, ip);
});
