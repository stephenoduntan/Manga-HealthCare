/**
 * Centralized Multi-Subdomain & Route Resolution Helper
 * Matches MANGA HEALTHCARE Master Ecosystem Topology (all 8 independent surfaces).
 * Pure universal module (safe for both Server Components and Client Components).
 *
 * Resolution priority:
 * 1. Explicit per-portal origins (`NEXT_PUBLIC_*_ORIGIN`) for staging / `.vercel.app` / custom URLs.
 * 2. Shared root domain (`NEXT_PUBLIC_ROOT_DOMAIN`) for staging or production subdomain trees.
 * 3. Automatic browser hostname derivation when hosted on a custom domain / staging domain (`useRuntimeHost = true`).
 * 4. Dedicated local development ports (`localhost:3000`, `3001`, `3003`–`3008`).
 */

export type PortalSurface =
  | 'marketing'
  | 'patient'
  | 'doctor'
  | 'admin'
  | 'partner'
  | 'help'
  | 'blog'
  | 'legal';

const SUBDOMAIN_LABELS: Record<PortalSurface, string> = {
  marketing: '',
  patient: '',
  doctor: 'doctor',
  admin: 'admin',
  partner: 'partner',
  help: 'help',
  blog: 'blog',
  legal: 'legal',
};

const KNOWN_PORTAL_PREFIXES = ['www.', 'app.', 'doctor.', 'partner.', 'admin.', 'help.', 'blog.', 'legal.'];

const EXPLICIT_ORIGINS: Record<PortalSurface, string | undefined> = {
  marketing: process.env.NEXT_PUBLIC_MARKETING_ORIGIN,
  patient: process.env.NEXT_PUBLIC_PATIENT_ORIGIN || process.env.NEXT_PUBLIC_MARKETING_ORIGIN,
  doctor: process.env.NEXT_PUBLIC_DOCTOR_ORIGIN,
  admin: process.env.NEXT_PUBLIC_ADMIN_ORIGIN,
  partner: process.env.NEXT_PUBLIC_PARTNER_ORIGIN,
  help: process.env.NEXT_PUBLIC_HELP_ORIGIN,
  blog: process.env.NEXT_PUBLIC_BLOG_ORIGIN,
  legal: process.env.NEXT_PUBLIC_LEGAL_ORIGIN,
};

const PRODUCTION_DEFAULTS: Record<PortalSurface, string> = {
  marketing: 'https://staging.mangahealthcare.com',
  patient: 'https://staging.mangahealthcare.com',
  doctor: 'https://staging-doctor.mangahealthcare.com',
  admin: 'https://staging-admin.mangahealthcare.com',
  partner: 'https://staging-partner.mangahealthcare.com',
  help: 'https://staging-help.mangahealthcare.com',
  blog: 'https://staging-blog.mangahealthcare.com',
  legal: 'https://staging-legal.mangahealthcare.com',
};

const LOCAL_ORIGINS: Record<PortalSurface, string> = {
  marketing: 'http://localhost:3000',
  patient: 'http://localhost:3000',
  doctor: 'http://localhost:3004',
  admin: 'http://localhost:3001',
  partner: 'http://localhost:3005',
  help: 'http://localhost:3006',
  blog: 'http://localhost:3007',
  legal: 'http://localhost:3008',
};

function buildSubdomainOrigin(protocol: string, rootDomain: string, portal: PortalSurface): string {
  const cleanRoot = rootDomain.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const sub = SUBDOMAIN_LABELS[portal];
  return sub ? `${protocol}//${sub}.${cleanRoot}` : `${protocol}//${cleanRoot}`;
}

function stripPortalPrefix(hostname: string): string {
  const lower = hostname.toLowerCase();
  for (const prefix of KNOWN_PORTAL_PREFIXES) {
    if (lower.startsWith(prefix)) {
      return lower.slice(prefix.length);
    }
  }
  return lower;
}

export function getPortalOrigin(portal: PortalSurface, useRuntimeHost = true): string {
  const explicit = EXPLICIT_ORIGINS[portal];
  if (explicit && explicit.trim()) {
    return explicit.trim().replace(/\/+$/, '');
  }

  const configuredRoot = process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim();
  if (configuredRoot) {
    const protocol = configuredRoot.includes('localhost') ? 'http:' : 'https:';
    return buildSubdomainOrigin(protocol, configuredRoot, portal);
  }

  if (useRuntimeHost && typeof window !== 'undefined') {
    const { hostname, protocol } = window.location;
    const lowerHost = hostname.toLowerCase();
    const isLocalHost = lowerHost === 'localhost' || lowerHost === '127.0.0.1' || lowerHost.endsWith('.localhost');
    const isVercelDefault = lowerHost.endsWith('.vercel.app');

    if (!isLocalHost && !isVercelDefault) {
      const derivedRoot = stripPortalPrefix(lowerHost);
      if (derivedRoot) {
        return buildSubdomainOrigin(protocol, derivedRoot, portal);
      }
    }
  }

  if (process.env.NODE_ENV === 'production' || process.env.NEXT_PUBLIC_USE_SUBDOMAINS === 'true') {
    return PRODUCTION_DEFAULTS[portal];
  }

  return LOCAL_ORIGINS[portal];
}

/**
 * Strips any legacy portal route prefix (`/patient`, `/doctor`, `/partner`, `/help`, `/blog`, `/legal`)
 * because each split Turborepo app mounts directly at `/` on its dedicated subdomain.
 */
export function normalizePortalRoutePath(routePath: string | undefined | null, fallback = '/'): string {
  const raw = (routePath || '').trim();
  if (!raw) return fallback;
  const cleaned = raw.replace(/^\/(?:patient|doctor|partner|help|blog|legal)(?=\/|\?|$)/, '');
  if (!cleaned) return '/';
  if (cleaned.startsWith('?')) return `/${cleaned}`;
  return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}

/**
 * Resolves a destination path to a full cross-portal origin URL.
 * Pass `useRuntimeHost = false` when generating SSR-deterministic initial HTML inside Client Components.
 */
export function getPortalUrl(portal: PortalSurface, subPath = '/', useRuntimeHost = true): string {
  const normalizedSub = normalizePortalRoutePath(subPath, '/');
  const origin = getPortalOrigin(portal, useRuntimeHost);
  return normalizedSub === '/' ? origin : `${origin}${normalizedSub}`;
}

/**
 * Resolves an href cleanly: if navigating within `currentSurface`, returns a root-relative path
 * (so in-app navigation stays on the exact current staging/production host); otherwise returns
 * the resolved cross-portal URL.
 */
export function resolvePortalHref(
  portal: PortalSurface,
  subPath = '/',
  currentSurface?: PortalSurface,
  useRuntimeHost = true,
): string {
  const normalizedSub = normalizePortalRoutePath(subPath, '/');
  const isSameHostGroup =
    Boolean(currentSurface && portal === currentSurface) ||
    ((currentSurface === 'marketing' || currentSurface === 'patient') &&
      (portal === 'marketing' || portal === 'patient'));
  if (isSameHostGroup) {
    return normalizedSub;
  }
  return getPortalUrl(portal, normalizedSub, useRuntimeHost);
}
