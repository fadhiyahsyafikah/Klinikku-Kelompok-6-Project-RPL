import { NextResponse } from 'next/server';
import { ROLE_HOME, SESSION_COOKIE, roleForPath } from '@/lib/constants';
import { verifyToken } from '@/lib/jwt';
/**
 * Guard sesi + role (FR-AUTH-05, NFR-SEC-03 lapis pertama).
 * Lapis kedua (role + kepemilikan data) ada di setiap Route Handler/service.
 */
export async function middleware(req) {
  const { pathname } = req.nextUrl;
  const isApi = pathname.startsWith('/api/');
  // NFR-SEC-06: periksa Origin pada metode mutasi
  if (isApi && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const origin = req.headers.get('origin');
    if (origin && new URL(origin).host !== req.headers.get('host')) {
      return NextResponse.json(
        { success: false, error: { code: 'BAD_ORIGIN', message: 'Permintaan ditolak.' } },
        { status: 403 },
      );
    }
  }
  // Endpoint/halaman publik
  if (pathname === '/api/auth/login' || pathname === '/api/health') return NextResponse.next();
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = await verifyToken(token);
  if (pathname === '/login') {
    if (session) return NextResponse.redirect(new URL(ROLE_HOME[session.role], req.url));
    return NextResponse.next();
  }
  if (!session) {
    if (isApi) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'UNAUTHENTICATED', message: 'Sesi Anda berakhir. Silakan masuk kembali.' },
        },
        { status: 401 },
      );
    }
    const url = new URL('/login', req.url);
    if (pathname !== '/') url.searchParams.set('next', pathname);
    if (token) url.searchParams.set('expired', '1');
    const res = NextResponse.redirect(url);
    if (token) res.cookies.set(SESSION_COOKIE, '', { path: '/', maxAge: 0 });
    return res;
  }
  if (pathname === '/') return NextResponse.redirect(new URL(ROLE_HOME[session.role], req.url));
  // Akses lintas role -> halaman 403 (dicatat ke audit log oleh halaman tersebut)
  if (!isApi) {
    const required = roleForPath(pathname);
    if (required && required !== session.role) {
      const headers = new Headers(req.headers);
      headers.set('x-denied-path', pathname);
      return NextResponse.rewrite(new URL('/forbidden', req.url), { request: { headers }, status: 403 });
    }
  }
  return NextResponse.next();
}
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
};
