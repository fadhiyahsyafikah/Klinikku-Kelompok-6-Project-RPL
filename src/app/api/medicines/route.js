import { route } from '@/lib/api';
import { searchMedicines } from '@/services/reference.service';
export const dynamic = 'force-dynamic';
export const GET = route(['DOKTER', 'ADMIN'], ({ req }) =>
  searchMedicines(req.nextUrl.searchParams.get('q') ?? undefined),
);
