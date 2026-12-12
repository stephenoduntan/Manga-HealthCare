/**
 * Centralized Multi-Subdomain & Route Resolution Helper
 * Matches MANGA HEALTHCARE Master Ecosystem Topology (all 8 independent surfaces).
 * Deterministic on both SSR and Client (zero hydration drift).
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

const USE_SUBDOMAINS =
  process.env.NEXT_PUBLIC_USE_SUBDOMAINS === 'true' ||
  (process.env.NODE_ENV === 'production' && process.env.NEXT_PUBLIC_USE_SUBDOMAINS !== 'false');

const SUBDOMAIN_ORIGINS: Record<PortalSurface, string> = {
  marketing: process.env.NEXT_PUBLIC_MARKETING_ORIGIN || 'https://mangahealthcare.com',
  patient: process.env.NEXT_PUBLIC_PATIENT_ORIGIN || 'https://app.mangahealthcare.com',
  doctor: process.env.NEXT_PUBLIC_DOCTOR_ORIGIN || 'https://doctor.mangahealthcare.com',
  admin: process.env.NEXT_PUBLIC_ADMIN_ORIGIN || 'https://admin.mangahealthcare.com',
  partner: process.env.NEXT_PUBLIC_PARTNER_ORIGIN || 'https://partner.mangahealthcare.com',
  help: process.env.NEXT_PUBLIC_HELP_ORIGIN || 'https://help.mangahealthcare.com',
  blog: process.env.NEXT_PUBLIC_BLOG_ORIGIN || 'https://blog.mangahealthcare.com',
  legal: process.env.NEXT_PUBLIC_LEGAL_ORIGIN || 'https://legal.mangahealthcare.com',
};

const LOCAL_ORIGINS: Record<PortalSurface, string> = {
  marketing: process.env.NEXT_PUBLIC_MARKETING_ORIGIN || 'http://localhost:3000',
  patient: process.env.NEXT_PUBLIC_PATIENT_ORIGIN || 'http://localhost:3003',
  doctor: process.env.NEXT_PUBLIC_DOCTOR_ORIGIN || 'http://localhost:3004',
  admin: process.env.NEXT_PUBLIC_ADMIN_ORIGIN || 'http://localhost:3001',
  partner: process.env.NEXT_PUBLIC_PARTNER_ORIGIN || 'http://localhost:3005',
  help: process.env.NEXT_PUBLIC_HELP_ORIGIN || 'http://localhost:3006',
  blog: process.env.NEXT_PUBLIC_BLOG_ORIGIN || 'http://localhost:3007',
  legal: process.env.NEXT_PUBLIC_LEGAL_ORIGIN || 'http://localhost:3008',
};

/**
 * Resolves a portal path to its dedicated subdomain origin (in production or when
 * NEXT_PUBLIC_USE_SUBDOMAINS=true) or its dedicated local Turborepo dev server origin.
 */
export function getPortalUrl(portal: PortalSurface, subPath = '/'): string {
  const normalizedSub = subPath.startsWith('/') ? subPath : `/${subPath}`;
  const origin = USE_SUBDOMAINS ? SUBDOMAIN_ORIGINS[portal] : LOCAL_ORIGINS[portal];

  if (normalizedSub === '/') {
    return origin;
  }
  return `${origin}${normalizedSub}`;
}
