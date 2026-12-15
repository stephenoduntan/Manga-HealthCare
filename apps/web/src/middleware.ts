import { NextRequest, NextResponse } from 'next/server';
import { computePortalRedirectUrl } from '@manga/portal-core/lib/domains';

const STATIC_EXT_RE = /\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|woff2?|ttf)$/i;

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (pathname.startsWith('/_next') || pathname.startsWith('/api') || STATIC_EXT_RE.test(pathname)) {
    return NextResponse.next();
  }

  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  const proto =
    req.headers.get('x-forwarded-proto') || req.nextUrl.protocol.replace(/:$/, '') || 'https';

  const target = computePortalRedirectUrl({
    currentSurface: 'marketing',
    pathname,
    search,
    host,
    protocol: proto,
  });

  if (target) {
    return NextResponse.redirect(target, 307);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
