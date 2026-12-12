import { NextRequest, NextResponse } from 'next/server';

/**
 * MANGA HEALTHCARE Multi-Subdomain Ecosystem Router
 *
 * Maps subdomain requests transparently to role-isolated App Router groups:
 * - app.mangahealthcare.com / app.localhost         -> /patient/*
 * - doctor.mangahealthcare.com / doctor.localhost   -> /doctor/*
 * - partner.mangahealthcare.com / partner.localhost -> /partner/*
 * - help.mangahealthcare.com / help.localhost       -> /help/*
 * - blog.mangahealthcare.com / blog.localhost       -> /blog/*
 * - legal.mangahealthcare.com / legal.localhost     -> /legal/*
 * - mangahealthcare.com/portal/*                    -> /patient/*
 */

const SUBDOMAIN_RULES: Array<{
  prefix: string;
  target: string;
  rootTarget: string;
}> = [
  { prefix: 'app.', target: '/patient', rootTarget: '/patient/home' },
  { prefix: 'doctor.', target: '/doctor', rootTarget: '/doctor' },
  { prefix: 'partner.', target: '/partner', rootTarget: '/partner' },
  { prefix: 'help.', target: '/help', rootTarget: '/help' },
  { prefix: 'blog.', target: '/blog', rootTarget: '/blog' },
  { prefix: 'legal.', target: '/legal', rootTarget: '/legal' },
];

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const rawHost =
    request.headers.get('x-forwarded-host')?.split(',')[0]?.trim() ||
    request.headers.get('host') ||
    '';
  const [rawHostname = '', rawPort = ''] = rawHost.split(':');
  const hostname = rawHostname.toLowerCase();
  const { pathname } = url;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  const activeRule = SUBDOMAIN_RULES.find((r) => hostname.startsWith(r.prefix));

  // Main apex domain or Vercel preview URLs: keep path-based routing + `/portal` alias
  if (!activeRule) {
    if (pathname === '/portal' || pathname.startsWith('/portal/')) {
      url.pathname = pathname.replace(/^\/portal/, '/patient');
      return NextResponse.rewrite(url);
    }
    return NextResponse.next();
  }

  // Enforce strict cross-subdomain isolation: redirect requests targeting another portal
  const baseDomain = hostname.slice(activeRule.prefix.length);
  const foreignRule = SUBDOMAIN_RULES.find(
    (r) =>
      r.prefix !== activeRule.prefix &&
      (pathname === r.target || pathname.startsWith(`${r.target}/`)),
  );

  if (foreignRule && baseDomain) {
    const strippedPath = pathname.slice(foreignRule.target.length) || '/';
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.hostname = `${foreignRule.prefix}${baseDomain}`;
    if (rawPort) redirectUrl.port = rawPort;
    redirectUrl.pathname = strippedPath;
    return NextResponse.redirect(redirectUrl, 307);
  }

  // Transparently rewrite clean subdomain paths into the internal App Router namespace
  if (pathname === '/') {
    url.pathname = activeRule.rootTarget;
    return NextResponse.rewrite(url);
  }

  if (pathname !== activeRule.target && !pathname.startsWith(`${activeRule.target}/`)) {
    url.pathname = `${activeRule.target}${pathname}`;
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
