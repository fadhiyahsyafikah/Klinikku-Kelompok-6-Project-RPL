import { parseBody, route } from '@/lib/api';
import { userCreateSchema } from '@/lib/validators';
import { createUser, listUsers } from '@/services/user.service';
export const dynamic = 'force-dynamic';
export const GET = route(['ADMIN'], ({ req }) =>
    listUsers(
        req.nextUrl.searchParams.get('q') ?? undefined,
        req.nextUrl.searchParams.get('role') ?? undefined,
    ),
);
export const POST = route(['ADMIN'], async ({ req, session, ip }) =>
    createUser(await parseBody(req, userCreateSchema), session, ip),
);
