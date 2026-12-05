import { ok, parseBody, route } from '@/lib/api';
import { addendumSchema } from '@/lib/validators';
import { addAddendum } from '@/services/record.service';
export const dynamic = 'force-dynamic';
export const POST = route(['DOKTER'], async ({ req, session, ip, params }) => {
  const { note } = await parseBody(req, addendumSchema);
  return ok(await addAddendum(params.id, note, session, ip), 201);
});
