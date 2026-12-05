import { parseBody, route } from '@/lib/api';
import { userUpdateSchema } from '@/lib/validators';
import { updateUser } from '@/services/user.service';
export const dynamic = 'force-dynamic';
export const PATCH = route(['ADMIN'], async ({ req, session, ip, params }) =>
    updateUser(params.id, await parseBody(req, userUpdateSchema), session, ip),
);
