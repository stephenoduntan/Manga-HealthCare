/**
 * Centralized Multi-Subdomain & Route Resolution Helper
 * Matches MANGA HEALTHCARE Master Ecosystem Topology (all 8 independent surfaces).
 * Pure universal module (safe for Edge Middleware, Server Components, and Client Components).
 *
 * Supports:
 * 1. Explicit per-portal origins (`NEXT_PUBLIC_*_ORIGIN`) for `.vercel.app` / custom deployments.
 * 2. Shared root domain (`NEXT_PUBLIC_ROOT_DOMAIN`) including hyphenated `staging.mangahealthcare.com`.
 * 3. Automatic host derivation from Edge Request `Host` or browser `window.location.host`:
 *    - Production dot-subdomains: `mangahealthcare.com`, `doctor.mangahealthcare.com`, etc.
 *    - Hyphenated staging domains: `staging.mangahealthcare.com`, `staging-doctor.mangahealthcare.com`, etc.
 * 4. Dedicated local development ports (`localhost:3000`, `3001`, `3004`–`3008`).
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

const KNOWN_DOT_PREFIXES = ['www.', 'app.', 'doctor.', 'partner.', 'admin.', 'help.', 'blog.', 'legal.'];
const KNOWN_STAGING_HYPHEN_PREFIXES = [
  'staging-doctor.',
  'staging-partner.',
  'staging-admin.',
  'staging-help.',
  'staging-blog.',
  'staging-legal.',
  'staging.',
];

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

function normalizeProtocol(protocol?: string | null, fallback = 'https:'): string {
  const raw = (protocol || fallback).trim().toLowerCase();
  return raw.endsWith(':') ? raw : `${raw}:`;
}

function buildDotSubdomainOrigin(protocol: string, rootDomain: string, portal: PortalSurface): string {
  const cleanRoot = rootDomain.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const sub = SUBDOMAIN_LABELS[portal];
  return sub ? `${protocol}//${sub}.${cleanRoot}` : `${protocol}//${cleanRoot}`;
}

function buildHyphenStagingOrigin(protocol: string, baseDomain: string, portal: PortalSurface): string {
  const cleanBase = baseDomain.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const sub = SUBDOMAIN_LABELS[portal];
  return sub ? `${protocol}//staging-${sub}.${cleanBase}` : `${protocol}//staging.${cleanBase}`;
}

function stripHostnameToRoot(hostWithOptionalPort: string): {
  mode: 'local' | 'vercel' | 'staging-hyphen' | 'production-dot';
  baseDomain: string;
} {
  const hostname = (hostWithOptionalPort.split(':')[0] || '').trim().toLowerCase();
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname.endsWith('.localhost')
  ) {
    return { mode: 'local', baseDomain: 'localhost' };
  }
  if (hostname.endsWith('.vercel.app')) {
    return { mode: 'vercel', baseDomain: hostname };
  }
  for (const prefix of KNOWN_STAGING_HYPHEN_PREFIXES) {
    if (hostname.startsWith(prefix)) {
      return { mode: 'staging-hyphen', baseDomain: hostname.slice(prefix.length) };
    }
  }
  for (const prefix of KNOWN_DOT_PREFIXES) {
    if (hostname.startsWith(prefix)) {
      const rest = hostname.slice(prefix.length);
      if (rest.startsWith('staging.')) {
        return { mode: 'staging-hyphen', baseDomain: rest.slice('staging.'.length) };
      }
      return { mode: 'production-dot', baseDomain: rest };
    }
  }
  return { mode: 'production-dot', baseDomain: hostname };
}

export function resolvePortalOriginFromHost(
  portal: PortalSurface,
  requestHost?: string | null,
  requestProtocol?: string | null,
  options?: { ignoreExplicitEnv?: boolean },
): string {
  if (!options?.ignoreExplicitEnv) {
    const explicit = EXPLICIT_ORIGINS[portal];
    if (explicit && explicit.trim()) {
      return explicit.trim().replace(/\/+$/, '');
    }
  }

  const hostInput = (requestHost || '').trim();
  if (hostInput) {
    const { mode, baseDomain } = stripHostnameToRoot(hostInput);
    const proto = normalizeProtocol(requestProtocol, mode === 'local' ? 'http:' : 'https:');
    if (mode === 'local') {
      return LOCAL_ORIGINS[portal];
    }
    if (mode === 'staging-hyphen' && baseDomain) {
      return buildHyphenStagingOrigin(proto, baseDomain, portal);
    }
    if (mode === 'production-dot' && baseDomain) {
      return buildDotSubdomainOrigin(proto, baseDomain, portal);
    }
  }

  const configuredRoot = process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim();
  if (configuredRoot) {
    const parsed = stripHostnameToRoot(configuredRoot);
    const protocol = normalizeProtocol(
      requestProtocol,
      parsed.mode === 'local' ? 'http:' : 'https:',
    );
    if (parsed.mode === 'staging-hyphen') {
      return buildHyphenStagingOrigin(protocol, parsed.baseDomain, portal);
    }
    return buildDotSubdomainOrigin(protocol, configuredRoot, portal);
  }

  if (process.env.NODE_ENV === 'production' || process.env.NEXT_PUBLIC_USE_SUBDOMAINS === 'true') {
    return PRODUCTION_DEFAULTS[portal];
  }

  return LOCAL_ORIGINS[portal];
}

export function getPortalOrigin(portal: PortalSurface, useRuntimeHost = true): string {
  const runtimeHost =
    useRuntimeHost && typeof window !== 'undefined' ? window.location.host : undefined;
  const runtimeProto =
    useRuntimeHost && typeof window !== 'undefined' ? window.location.protocol : undefined;
  return resolvePortalOriginFromHost(portal, runtimeHost, runtimeProto);
}

/**
 * Strips any legacy portal route prefix (`/patient`, `/doctor`, `/partner`, `/help`, `/blog`, `/legal`)
 * because each split Turborepo app mounts directly at `/` on its dedicated subdomain.
 */
export function normalizePortalRoutePath(routePath: string | undefined | null, fallback = '/'): string {
  const raw = (routePath || '').trim();
  if (!raw) return fallback;
  const cleaned = raw.replace(/^\/(?:patient|patients|doctor|doctors|partner|partners|admin|help|blog|legal)(?=\/|\?|$)/, '');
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

export function getSubdomainUrl(
  portal: PortalSurface,
  subPath = '/',
  useRuntimeHost = true,
): string {
  return getPortalUrl(portal, subPath, useRuntimeHost);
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

const SEGMENT_TO_SURFACE: Record<string, PortalSurface> = {
  patient: 'patient',
  patients: 'patient',
  doctor: 'doctor',
  doctors: 'doctor',
  partner: 'partner',
  partners: 'partner',
  admin: 'admin',
  help: 'help',
  blog: 'blog',
  legal: 'legal',
};

/**
 * Edge Middleware helper: redirects path-based portal access (e.g. `mangahealthcare.com/doctor/auth`
 * or `staging.mangahealthcare.com/partner`) to its dedicated subdomain while stripping redundant
 * subdomain prefixes (e.g. `doctor.mangahealthcare.com/doctor/schedule` -> `/schedule`).
 *
 * Returns `null` when no redirect is required.
 */
export function computePortalRedirectUrl(params: {
  currentSurface: PortalSurface;
  pathname: string;
  search?: string;
  host?: string | null;
  protocol?: string | null;
}): string | null {
  const pathname = params.pathname || '/';
  const search = params.search || '';
  const cleanSegMatch = pathname.match(/^\/([a-zA-Z0-9-]+)(\/.*)?$/);
  if (!cleanSegMatch) return null;

  const firstSegRaw = cleanSegMatch[1];
  if (!firstSegRaw) return null;
  const firstSeg = firstSegRaw.toLowerCase();
  const restPath = cleanSegMatch[2] || '/';
  const matchedSurface = SEGMENT_TO_SURFACE[firstSeg];
  if (!matchedSurface) return null;

  const { currentSurface, host, protocol } = params;

  // Admin portal legitimately owns `/doctors` (Vetting & Verification queue); only `/admin` is a redundant prefix.
  if (currentSurface === 'admin' && (firstSeg === 'doctor' || firstSeg === 'doctors')) {
    return null;
  }

  // Help Center legitimately owns `/doctors`, `/partners`, and `/patients` help category routes.
  if (
    currentSurface === 'help' &&
    (firstSeg === 'doctors' || firstSeg === 'partners' || firstSeg === 'patients')
  ) {
    return null;
  }

  const isCurrentSameHostGroup =
    matchedSurface === currentSurface ||
    ((currentSurface === 'marketing' || currentSurface === 'patient') &&
      matchedSurface === 'patient');

  const proto = normalizeProtocol(
    protocol,
    host && (host.includes('localhost') || host.startsWith('127.0.0.1')) ? 'http:' : 'https:',
  );

  // Strip redundant portal prefix on the matching subdomain (e.g. doctor.mangahealthcare.com/doctor -> /)
  // or canonicalize /patient -> /home on the main web domain.
  if (isCurrentSameHostGroup) {
    const targetPath =
      matchedSurface === 'patient' && (restPath === '/' || !restPath)
        ? '/home'
        : restPath || '/';
    if (!host) return `${targetPath}${search}`;
    return `${proto}//${host}${targetPath}${search}`;
  }

  // Redirect cross-portal path (e.g. mangahealthcare.com/doctor -> https://doctor.mangahealthcare.com)
  const targetOrigin = resolvePortalOriginFromHost(matchedSurface, host, proto);
  if (!targetOrigin) return null;

  // Guard against infinite redirect loops if EXPLICIT_ORIGINS resolves back to the current host
  if (host) {
    try {
      const targetUrlHost = new URL(targetOrigin).host.toLowerCase();
      if (targetUrlHost === host.toLowerCase()) {
        return null;
      }
    } catch {
      // continue
    }
  }

  const normalizedRest = restPath === '/' ? '' : restPath;
  return `${targetOrigin}${normalizedRest}${search}`;
}
