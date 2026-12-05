import { parseBody, route } from '@/lib/api';
import { recordSchema } from '@/lib/validators';
import { updateRecord } from '@/services/record.service';
export const dynamic = 'force-dynamic';
export const PATCH = route(['DOKTER'], async ({ req, session, ip, params }) =>
  updateRecord(params.id, await parseBody(req, recordSchema), session, ip),
);
