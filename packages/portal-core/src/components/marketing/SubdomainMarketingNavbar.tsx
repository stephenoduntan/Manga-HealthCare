'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Building2,
  ChevronDown,
  HelpCircle,
  Menu,
  Stethoscope,
  X,
} from 'lucide-react';
import { PortalSurface, resolvePortalHref } from '@manga/portal-core/lib/domains';
import { trackMarketingEvent } from '@manga/portal-core/lib/analytics';
import {
  CLINICIAN_SPECIALTY_SECTIONS,
  RESOURCE_LINKS,
  getFeaturesForSurface,
  type MarketingFeatureSurface,
} from '@manga/portal-core/data/marketingCatalog';

export type MarketingSurface = 'marketing' | 'doctor' | 'partner' | 'help' | 'blog' | 'legal';

type DropdownKey = 'features' | 'solution' | 'how-it-works' | 'resources';

const SUBTITLE_MAP: Record<MarketingSurface, string> = {
  marketing: 'Patient Care',
  doctor: 'Clinician',
  partner: 'Partner Network',
  help: 'Help Centre',
  blog: 'Clinical Journal',
  legal: 'NDPR & Legal Hub',
};

const SUPPORTING_NAV: Record<'help' | 'blog' | 'legal', Array<{ label: string; subPath: string }>> = {
  help: [
    { label: 'Help Hub', subPath: '/' },
    { label: 'Patients', subPath: '/patients' },
    { label: 'Clinician', subPath: '/doctors' },
    { label: 'Partners', subPath: '/partners' },
  ],
  blog: [
    { label: 'All Articles', subPath: '/' },
    { label: 'Patient Guides', subPath: '/?cat=patient' },
    { label: 'Mental Health', subPath: '/?cat=therapy' },
    { label: 'Clinician Journal', subPath: '/?cat=clinical' },
  ],
  legal: [
    { label: 'Privacy', subPath: '/ndpr-privacy' },
    { label: 'Terms', subPath: '/terms' },
    { label: 'Consent', subPath: '/telemedicine-consent' },
    { label: 'Emergency', subPath: '/emergency-disclaimer' },
  ],
};

function getAlternateProducts(activeSurface: MarketingSurface) {
  const catalog: Array<{
    surface: PortalSurface;
    title: string;
    desc: string;
    badge: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      surface: 'marketing',
      title: 'Patients & Families',
      desc: 'Browser triage, instant GP lobby & scheduled specialist visits.',
      badge: 'mangahealthcare.com',
      icon: Stethoscope,
    },
    {
      surface: 'doctor',
      title: 'Clinicians',
      desc: 'MDCN/CPCN/NACP care workspace',
      badge: 'doctor.mangahealthcare.com',
      icon: Stethoscope,
    },
    {
      surface: 'partner',
      title: 'Partners',
      desc: 'Pharmacies, labs, radiology & referral hospitals',
      badge: 'partner.mangahealthcare.com',
      icon: Building2,
    },
  ];
  return catalog.filter((item) => item.surface !== activeSurface);
}

function getHowItWorksItems(activeSurface: MarketingSurface) {
  const isPartner = activeSurface === 'partner';
  return [
    {
      label: 'Getting Started',
      subPath: '/getting-started',
      desc: isPartner
        ? 'From signup & accreditation to counter PAT-XXXX fulfillment.'
        : 'Step-by-step from signup & onboarding to getting paid biweekly.',
    },
    {
      label: 'Specialty you can offer',
      subPath: '/specialties',
      desc: isPartner
        ? 'Pharmacy, Diagnostic Lab, Radiology & Referral Hospital tiers.'
        : 'GP (MDCN), Psychiatrist (MDCN), Counsellor & Clinical Psychologist.',
    },
    {
      label: 'Requirement',
      subPath: '/requirements',
      desc: isPartner
        ? 'CAC, PCN, MLSCN, RRBN & State MoH / HEFAMAA verification docs.'
        : 'MDCN / CPCN / NACP licenses, degrees & Locum ID checklist.',
    },
    {
      label: 'Earnings & Payment',
      subPath: '/earnings',
      desc: isPartner
        ? 'Zero Beta subscription fees & direct patient counter settlement.'
        : 'Platform NGN rates, NUBAN lookup & 14-day ACCRUED payout cycle.',
    },
  ];
}

export function SubdomainMarketingTopBar({ activeSurface }: { activeSurface: MarketingSurface }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const roleLinks: Array<{ surface: PortalSurface; label: string }> = [
    { surface: 'marketing', label: 'For Patients' },
    { surface: 'doctor', label: 'For Doctors & Therapists' },
    { surface: 'partner', label: 'For Pharmacies & Labs' },
  ];

  return (
    <div className="bg-[#0a3922] text-[#fffefc] px-4 py-2 text-[11px] border-b border-[#ff643b]/25">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-4">
          {roleLinks.map((item) => {
            const isCurrent = activeSurface === item.surface;
            return (
              <Link
                key={item.surface}
                href={resolvePortalHref(item.surface, '/', activeSurface, mounted)}
                className={`transition inline-flex items-center gap-1.5 ${
                  isCurrent ? 'text-[#31ce01] font-semibold' : 'text-[#cfe7d3] hover:text-white'
                }`}
              >
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-4 text-[#cfe7d3]">
          <Link
            href={resolvePortalHref('help', '/', activeSurface, mounted)}
            className="hover:text-white inline-flex items-center gap-1"
          >
            <HelpCircle className="w-3 h-3" />
            <span>Help Centre</span>
          </Link>
          <Link
            href={resolvePortalHref('blog', '/', activeSurface, mounted)}
            className="hover:text-white inline-flex items-center gap-1"
          >
            <BookOpen className="w-3 h-3" />
            <span>Blog</span>
          </Link>
          <Link
            href={resolvePortalHref('legal', '/emergency-disclaimer', activeSurface, mounted)}
            className="text-[#ffede8] hover:text-[#ff643b] inline-flex items-center gap-1 font-semibold"
          >
            <AlertTriangle className="w-3 h-3 text-[#ff643b]" />
            <span>Not for Emergencies • Call 112</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

function parseBackgroundLuminance(bg: string): number | null {
  const match = bg.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (!match) return null;
  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  const a = match[4] !== undefined ? Number(match[4]) : 1;
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) || a < 0.15) return null;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function isBackdropDarkAtElement(
  el: HTMLElement | null,
  headerEl: HTMLElement | null,
  fallback: boolean,
): boolean {
  if (!el || typeof document === 'undefined' || typeof window === 'undefined') return fallback;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return fallback;
  const cx = Math.min(Math.max(rect.left + rect.width / 2, 1), window.innerWidth - 2);
  const cy = Math.min(Math.max(rect.top + rect.height / 2, 1), window.innerHeight - 2);

  const stack = document.elementsFromPoint(cx, cy);
  for (const node of stack) {
    if (headerEl && headerEl.contains(node)) continue;
    if (!(node instanceof HTMLElement)) continue;
    if (node.tagName === 'CANVAS') continue;
    const themeHost = node.closest('[data-nav-theme]');
    if (themeHost && (!headerEl || !headerEl.contains(themeHost))) {
      const theme = themeHost.getAttribute('data-nav-theme');
      if (theme === 'dark') return true;
      if (theme === 'light') return false;
    }
    const lum = parseBackgroundLuminance(window.getComputedStyle(node).backgroundColor);
    if (lum !== null) {
      return lum < 0.38;
    }
  }

  const bodyLum = parseBackgroundLuminance(window.getComputedStyle(document.body).backgroundColor);
  return bodyLum !== null ? bodyLum < 0.38 : fallback;
}

export function SubdomainMarketingNavbar({ activeSurface }: { activeSurface: MarketingSurface }) {
  const pathname = usePathname() || '/';
  const [mounted, setMounted] = useState(false);
  const [openMenu, setOpenMenu] = useState<DropdownKey | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<DropdownKey | null>(null);
  const isDefaultDarkHero = activeSurface === 'marketing' && pathname === '/';
  const [zoneDark, setZoneDark] = useState({
    logo: isDefaultDarkHero,
    nav: isDefaultDarkHero,
    actions: isDefaultDarkHero,
  });
  const headerRef = useRef<HTMLElement>(null);
  const navContainerRef = useRef<HTMLDivElement>(null);
  const logoZoneRef = useRef<HTMLAnchorElement>(null);
  const navZoneRef = useRef<HTMLElement>(null);
  const actionsZoneRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const fallback = activeSurface === 'marketing' && pathname === '/';
    let rafId = 0;

    const sampleZones = () => {
      rafId = 0;
      const headerEl = headerRef.current;
      const logo = isBackdropDarkAtElement(logoZoneRef.current, headerEl, fallback);
      const nav = isBackdropDarkAtElement(navZoneRef.current, headerEl, fallback);
      const actions = isBackdropDarkAtElement(actionsZoneRef.current, headerEl, fallback);
      setZoneDark((prev) =>
        prev.logo === logo && prev.nav === nav && prev.actions === actions
          ? prev
          : { logo, nav, actions },
      );
    };

    const scheduleSample = () => {
      if (!rafId) rafId = window.requestAnimationFrame(sampleZones);
    };

    setZoneDark({ logo: fallback, nav: fallback, actions: fallback });
    scheduleSample();
    window.addEventListener('scroll', scheduleSample, { passive: true });
    window.addEventListener('resize', scheduleSample, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleSample);
      window.removeEventListener('resize', scheduleSample);
    };
  }, [activeSurface, pathname]);

  useEffect(() => {
    setOpenMenu(null);
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!openMenu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    const onMouseDown = (e: MouseEvent) => {
      if (navContainerRef.current && !navContainerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [openMenu]);

  const isCorePortal =
    activeSurface === 'marketing' || activeSurface === 'doctor' || activeSurface === 'partner';
  const featureSurface: MarketingFeatureSurface =
    activeSurface === 'doctor' || activeSurface === 'partner' ? activeSurface : 'marketing';
  const activeFeatures = getFeaturesForSurface(featureSurface);
  const alternateProducts = getAlternateProducts(activeSurface);
  const howItWorksItems = getHowItWorksItems(activeSurface);

  const authSurface: PortalSurface =
    activeSurface === 'doctor' ? 'doctor' : activeSurface === 'partner' ? 'partner' : 'patient';

  const homeHref = resolvePortalHref(activeSurface, '/', activeSurface, mounted);
  const loginHref = resolvePortalHref(authSurface, '/auth', activeSurface, mounted);
  const getStartedHref = resolvePortalHref(
    authSurface,
    activeSurface === 'doctor'
      ? '/auth?mode=apply'
      : activeSurface === 'partner'
      ? '/auth?flow=signup'
      : '/auth?flow=signup&intent=instant',
    activeSurface,
    mounted,
  );

  const getStartedBtnClass =
    activeSurface === 'doctor'
      ? 'bg-[#ff643b] hover:bg-[#3552eb] text-white'
      : activeSurface === 'partner'
      ? 'bg-[#ff643b] hover:bg-[#0f3e17] text-white'
      : 'bg-[#ff643b] hover:brightness-105 text-white';

  const resolveResourceHref = (item: (typeof RESOURCE_LINKS)[number]) => {
    if (item.kind === 'surface') {
      return resolvePortalHref(item.surface, item.subPath, activeSurface, mounted);
    }
    const targetSurface: PortalSurface = isCorePortal ? activeSurface : 'marketing';
    return resolvePortalHref(targetSurface, item.subPath, activeSurface, mounted);
  };

  const navItemTone = (isActive: boolean) =>
    zoneDark.nav
      ? isActive
        ? 'text-white bg-white/15'
        : 'text-[#f2efe9] hover:text-white hover:bg-white/15'
      : isActive
      ? 'text-[#0a3922]'
      : 'text-[#222326] hover:text-[#0a3922] hover:bg-white/75';

  return (
    <header ref={headerRef} className="fixed top-3 right-0 left-0 sm:top-4 z-50 px-4 sm:px-6 lg:px-8">
      <div ref={navContainerRef} className="max-w-7xl mx-auto">
        {/* OhMD-Aligned 3-Zone Floating Bar: Logo || Nav Items || Login + Get started */}
        <div className="h-16 sm:h-[68px] flex items-center justify-between gap-4">
          {/* Zone 1: Logo */}
          <Link ref={logoZoneRef} href={homeHref} className="flex items-center gap-2.5 shrink-0 group w-max md:w-[233.638px]">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center font-serif text-lg group-hover:scale-105 transition-all duration-200 ${
                zoneDark.logo ? 'bg-[#e1f4df] text-[#0a3922]' : 'bg-[#0a3922] text-[#e1f4df]'
              }`}
            >
              M
            </div>
            <div className="leading-none">
              <span
                className={`hidden md:block font-serif text-lg sm:text-xl tracking-tight block font-normal transition-colors duration-200 ${
                  zoneDark.logo ? 'text-[#f8f3eb]' : 'text-[#080331]'
                }`}
              >
                Manga Healthcare
              </span>
              {/* <span className="text-[10px] font-medium text-[#0f3e17] tracking-wide block mt-0.5">
                {SUBTITLE_MAP[activeSurface]}
              </span> */}
            </div>
          </Link>

          {/* Zone 2: Centered Navigation Items */}
          <nav
            ref={navZoneRef}
            aria-label="Primary Navigation"
            className={`hidden lg:flex items-center justify-center gap-1 xl:gap-2 backdrop-blur-md border rounded-2xl py-2 px-2 transition-colors duration-200 ${
              zoneDark.nav
                ? 'bg-white/10 border-white/20 shadow-[0_10px_30px_rgba(0,0,0,0.22)]'
                : 'bg-white/35 border-[#e6e3dc] shadow-[0_10px_30px_rgba(75,68,57,0.08)]'
            }`}
          >
            {isCorePortal ? (
              <>
                {/* 1. Features Dropdown (Domain-Scoped Only) */}
                <div
                  className="relative"
                  onMouseEnter={() => setOpenMenu('features')}
                  onMouseLeave={() => setOpenMenu((cur) => (cur === 'features' ? null : cur))}
                >
                  <button
                    type="button"
                    aria-expanded={openMenu === 'features'}
                    onClick={() => setOpenMenu((cur) => (cur === 'features' ? null : 'features'))}
                    className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-sm font-medium transition-colors duration-200 cursor-pointer ${navItemTone(
                      openMenu === 'features' || pathname.startsWith('/features'),
                    )}`}
                  >
                    <span>Products</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        openMenu === 'features' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {openMenu === 'features' && (
                    <div className="absolute left-0 top-full pt-3 w-[580px] xl:w-[640px] z-50">
                      <div className="bg-white rounded-2xl border border-[#e6e3dc] shadow-[0_20px_48px_rgba(75,68,57,0.14)] p-5 space-y-4">
                        <div className="grid grid-cols-2 gap-2.5">
                          <Link
                            href={resolvePortalHref(activeSurface, '/features', activeSurface, mounted)}
                            onClick={() => {
                              setOpenMenu(null);
                              trackMarketingEvent('cta_click', {
                                surface: activeSurface,
                                nav_item: 'products',
                                feature: 'overview',
                              });
                            }}
                            className={`p-3 rounded-xl border transition block ${
                              pathname === '/features'
                                ? 'bg-[#e1f4df]/60 border-[#0f3e17]/30'
                                : 'border-transparent hover:bg-[#f8f3eb] hover:border-[#efeeeb]'
                            }`}
                          >
                            <strong className="text-xs font-semibold text-[#0e0f10] block">
                              Overview
                            </strong>
                          </Link>
                          {activeFeatures.map((feat) => (
                            <Link
                              key={feat.slug}
                              href={resolvePortalHref(
                                activeSurface,
                                `/features/${feat.slug}`,
                                activeSurface,
                                mounted,
                              )}
                              onClick={() => {
                                setOpenMenu(null);
                                trackMarketingEvent('cta_click', {
                                  surface: activeSurface,
                                  nav_item: 'products',
                                  feature: feat.slug,
                                });
                              }}
                              className={`p-3 rounded-xl border transition block ${
                                pathname === `/features/${feat.slug}`
                                  ? 'bg-[#e1f4df]/60 border-[#0f3e17]/30'
                                  : 'border-transparent hover:bg-[#f8f3eb] hover:border-[#efeeeb]'
                              }`}
                            >
                              <strong className="text-xs font-semibold text-[#0e0f10] block">
                                {feat.shortTitle}
                              </strong>
                              {/* <span className="text-[11px] text-[#747679] line-clamp-2 mt-0.5 block leading-snug">
                                {feat.tagline}
                              </span> */}
                            </Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 2A. Solution Mega-Menu (Patient Only) */}
                {activeSurface === 'marketing' && (
                  <div
                    className="relative"
                    onMouseEnter={() => setOpenMenu('solution')}
                    onMouseLeave={() => setOpenMenu((cur) => (cur === 'solution' ? null : cur))}
                  >
                    <button
                      type="button"
                      aria-expanded={openMenu === 'solution'}
                      onClick={() => setOpenMenu((cur) => (cur === 'solution' ? null : 'solution'))}
                      className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-sm font-medium transition-colors duration-200 cursor-pointer ${navItemTone(
                        openMenu === 'solution' || pathname.startsWith('/specialties'),
                      )}`}
                    >
                      <span>Solutions</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          openMenu === 'solution' ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {openMenu === 'solution' && (
                      <div className="absolute left-1/2 -translate-x-1/2 top-full pt-3 w-[780px] xl:w-[880px] z-50">
                        <div className="bg-white rounded-2xl border border-[#e6e3dc] shadow-[0_20px_48px_rgba(75,68,57,0.14)] p-6 grid grid-cols-12 gap-6">
                          {/* Section 1 (Left): Platforms */}
                          <div className="col-span-4 border-r border-[#efeeeb] pr-5 space-y-3">
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#4865ff] block">
                                Platforms
                              </span>
                            </div>
                            <div className="space-y-2.5">
                              {alternateProducts.map((prod) => {
                                const Icon = prod.icon;
                                return (
                                  <Link
                                    key={prod.surface}
                                    href={resolvePortalHref(prod.surface, '/', activeSurface, mounted)}
                                    onClick={() => {
                                      setOpenMenu(null);
                                      trackMarketingEvent('cross_portal_nav', {
                                        from_surface: activeSurface,
                                        to_surface: prod.surface,
                                        placement: 'solution_mega_menu',
                                      });
                                    }}
                                    className="block p-3.5 rounded-lg bg-[#f8f3eb]/75 hover:bg-[#e1f4df]/70 border border-[#efeeeb] transition group"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#0e0f10]">
                                        <Icon className="w-3.5 h-3.5 text-[#0f3e17]" />
                                        {prod.title}
                                      </span>
                                      <ArrowRight className="w-3.5 h-3.5 text-[#747679] group-hover:translate-x-0.5 transition-transform" />
                                    </div>
                                    <p className="text-[11px] text-[#747679] mt-1 leading-snug">
                                      {prod.desc}
                                    </p>
                                  </Link>
                                );
                              })}
                            </div>
                          </div>

                          {/* Section 2 (Right): Specialties */}
                          <div className="col-span-8 space-y-3">
                            <div>
                              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#0f3e17] block">
                                Specialties
                              </span>
                            </div>

                            {/* Overview as first item on the Specialties side */}
                            {/* <Link
                              href="/specialties"
                              onClick={() => setOpenMenu(null)}
                              className={`block px-3 py-2.5 rounded-xl border transition ${
                                pathname === '/specialties'
                                  ? 'bg-[#e1f4df]/60 border-[#0f3e17]/30'
                                  : 'bg-[#f8f3eb]/60 border-[#efeeeb] hover:bg-[#f8f3eb]'
                              }`}
                            >
                              <strong className="text-xs font-semibold text-[#0e0f10] block">
                                Overview
                              </strong>
                            </Link> */}

                            <div className="gap-4 max-h-[380px] overflow-y-auto pr-1">
                              {/* Mental & Behavioral Health (6 items) */}
                              <div className="grid grid-cols-3 space-y-1.5 gap-x-2 gap-y-1">
                                {/* <span className="text-[10px] font-semibold uppercase tracking-wider text-[#747679] block px-2 pb-0.5">
                                  {CLINICIAN_SPECIALTY_SECTIONS[0]!.title}
                                </span> */}
                                  <Link
                                    href="/specialties"
                                    onClick={() => setOpenMenu(null)}
                                    className={`block px-2.5 py-1.5 rounded-xl border transition ${
                                      pathname === '/specialties'
                                        ? 'bg-[#e1f4df]/60 border-[#0f3e17]/30'
                                        : 'bg-[#f8f3eb]/60 border-[#efeeeb] hover:bg-[#f8f3eb]'
                                    }`}
                                  >
                                    <strong className="text-xs font-semibold text-[#0e0f10] block">
                                      Overview
                                    </strong>
                                  </Link>
                                {CLINICIAN_SPECIALTY_SECTIONS[0]!.items.map((spec) => (
                                  <Link
                                    key={spec.slug}
                                    href={`/specialties/${spec.slug}`}
                                    onClick={() => setOpenMenu(null)}
                                    className={`block px-2.5 py-1.5 rounded-lg transition ${
                                      pathname === `/specialties/${spec.slug}`
                                        ? 'bg-[#e1f4df]/60 text-[#0f3e17]'
                                        : 'hover:bg-[#f8f3eb] text-[#0e0f10]'
                                    }`}
                                  >
                                    <strong className="text-xs font-semibold block">
                                      {spec.shortTitle}
                                    </strong>
                                  </Link>
                                ))}

                                {CLINICIAN_SPECIALTY_SECTIONS[1]!.items.map((spec) => (
                                    <Link
                                      key={spec.slug}
                                      href={`/specialties/${spec.slug}`}
                                      onClick={() => setOpenMenu(null)}
                                      className={`block px-2.5 py-1.5 rounded-lg transition ${
                                        pathname === `/specialties/${spec.slug}`
                                          ? 'bg-[#e1f4df]/60 text-[#0f3e17]'
                                          : 'hover:bg-[#f8f3eb] text-[#0e0f10]'
                                      }`}
                                    >
                                      <strong className="text-xs font-semibold block leading-snug">
                                        {spec.shortTitle}
                                      </strong>
                                    </Link>
                                  ))}
                              </div>

                              {/* Medical (11 items) */}
                              <div className="hidden col-span-8 space-y-1.5 pl-4">
                                {/* <span className="text-[10px] font-semibold uppercase tracking-wider text-[#747679] block px-2 pb-0.5">
                                  {CLINICIAN_SPECIALTY_SECTIONS[1]!.title}
                                </span> */}
                                <div className="grid grid-cols-2 auto-rows-max gap-x-2 gap-y-1">
                                  {CLINICIAN_SPECIALTY_SECTIONS[1]!.items.map((spec) => (
                                    <Link
                                      key={spec.slug}
                                      href={`/specialties/${spec.slug}`}
                                      onClick={() => setOpenMenu(null)}
                                      className={`block px-2.5 py-1.5 rounded-lg transition ${
                                        pathname === `/specialties/${spec.slug}`
                                          ? 'bg-[#e1f4df]/60 text-[#0f3e17]'
                                          : 'hover:bg-[#f8f3eb] text-[#0e0f10]'
                                      }`}
                                    >
                                      <strong className="text-xs font-semibold block leading-snug">
                                        {spec.shortTitle}
                                      </strong>
                                    </Link>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 2B. How it works Dropdown (Doctor & Partner Only) */}
                {(activeSurface === 'doctor' || activeSurface === 'partner') && (
                  <div
                    className="relative"
                    onMouseEnter={() => setOpenMenu('how-it-works')}
                    onMouseLeave={() => setOpenMenu((cur) => (cur === 'how-it-works' ? null : cur))}
                  >
                    <button
                      type="button"
                      aria-expanded={openMenu === 'how-it-works'}
                      onClick={() =>
                        setOpenMenu((cur) => (cur === 'how-it-works' ? null : 'how-it-works'))
                      }
                      className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-sm font-medium transition-colors duration-200 cursor-pointer ${navItemTone(
                        openMenu === 'how-it-works' ||
                          pathname === '/getting-started' ||
                          pathname.startsWith('/specialties') ||
                          pathname === '/requirements' ||
                          pathname === '/earnings',
                      )}`}
                    >
                      <span>How it works</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          openMenu === 'how-it-works' ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {openMenu === 'how-it-works' && (
                      <div className="absolute left-0 top-full pt-3 w-[430px] z-50">
                        <div className="bg-white rounded-2xl border border-[#e6e3dc] shadow-[0_20px_48px_rgba(75,68,57,0.14)] p-4 space-y-1.5">
                          {howItWorksItems.map((item) => (
                            <Link
                              key={item.subPath}
                              href={resolvePortalHref(activeSurface, item.subPath, activeSurface, mounted)}
                              onClick={() => setOpenMenu(null)}
                              className={`block p-3 rounded-xl transition ${
                                pathname === item.subPath
                                  ? 'bg-[#e1f4df]/65 text-[#0f3e17]'
                                  : 'hover:bg-[#f8f3eb] text-[#0e0f10]'
                              }`}
                            >
                              <strong className="text-xs font-semibold block">{item.label}</strong>
                              <span className="text-[11px] text-[#747679] block mt-0.5 leading-snug">
                                {item.desc}
                              </span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 3. Resources Dropdown (All Portals) */}
                <div
                  className="relative"
                  onMouseEnter={() => setOpenMenu('resources')}
                  onMouseLeave={() => setOpenMenu((cur) => (cur === 'resources' ? null : cur))}
                >
                  <button
                    type="button"
                    aria-expanded={openMenu === 'resources'}
                    onClick={() => setOpenMenu((cur) => (cur === 'resources' ? null : 'resources'))}
                    className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-sm font-medium transition-colors duration-200 cursor-pointer ${navItemTone(
                      openMenu === 'resources' ||
                        pathname === '/how-it-works' ||
                        pathname === '/about' ||
                        pathname === '/faq' ||
                        pathname === '/contact',
                    )}`}
                  >
                    <span>Resources</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        openMenu === 'resources' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {openMenu === 'resources' && (
                    <div className="absolute right-0 top-full pt-3 w-[340px] z-50">
                      <div className="bg-white rounded-2xl border border-[#e6e3dc] shadow-[0_20px_48px_rgba(75,68,57,0.14)] p-4 space-y-1">
                        {RESOURCE_LINKS.map((item) => {
                          const Icon = item.icon;
                          return (
                            <Link
                              key={item.key}
                              href={resolveResourceHref(item)}
                              onClick={() => {
                                setOpenMenu(null);
                                trackMarketingEvent('cta_click', {
                                  surface: activeSurface,
                                  nav_item: 'resources',
                                  resource: item.key,
                                });
                              }}
                              className="flex items-center gap-3 p-3 rounded-xl hover:bg-[#f8f3eb] transition"
                            >
                              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#f8f3eb] text-[#0a3922] shrink-0">
                                <Icon className="w-4 h-4" />
                              </span>
                              <strong className="text-xs font-semibold text-[#0e0f10] block">
                                {item.label}
                              </strong>
                              {/* <span className="text-[11px] text-[#747679] block mt-0.5 leading-snug">
                                {item.desc}
                              </span> */}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* 4. Pricing (Patient Only) */}
                {activeSurface === 'marketing' && (
                  <Link
                    href="/pricing"
                    className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-colors duration-200 ${navItemTone(
                      pathname === '/pricing',
                    )}`}
                  >
                    Pricing
                  </Link>
                )}
              </>
            ) : (
              <>
                {SUPPORTING_NAV[activeSurface as 'help' | 'blog' | 'legal'].map((item) => (
                  <Link
                    key={item.label}
                    href={resolvePortalHref(activeSurface, item.subPath, activeSurface, mounted)}
                    className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors duration-200 ${navItemTone(
                      pathname === item.subPath,
                    )}`}
                  >
                    {item.label}
                  </Link>
                ))}
                <Link
                  href={resolvePortalHref('marketing', '/', activeSurface, mounted)}
                  className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors duration-200 ${navItemTone(
                    false,
                  )}`}
                >
                  Patient Care
                </Link>
              </>
            )}
          </nav>

          {/* Zone 3: Buttons (Login, Get started) */}
          <div
            ref={actionsZoneRef}
            className={`flex items-center gap-2.5 shrink-0 backdrop-blur-md border rounded-2xl py-2 px-2 transition-colors duration-200 ${
              zoneDark.actions
                ? 'bg-white/10 border-white/20'
                : 'bg-white/35 border-[#e6e3dc]'
            }`}
          >
            <Link
              href={loginHref}
              onClick={() =>
                trackMarketingEvent('cta_click', {
                  surface: activeSurface,
                  action: 'login',
                  placement: 'navbar',
                })
              }
              className={`hidden sm:inline-flex items-center px-4 py-2 rounded-xl text-sm font-semibold transition-colors duration-200 ${
                zoneDark.actions
                  ? 'text-[#f8f3eb] hover:text-white hover:bg-white/15'
                  : 'text-[#080331] hover:text-[#0a3922] hover:bg-white/75'
              }`}
            >
              Login
            </Link>
            <Link
              href={getStartedHref}
              onClick={() =>
                trackMarketingEvent('begin_onboarding', {
                  surface: activeSurface,
                  placement: 'navbar',
                })
              }
              className={`inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${getStartedBtnClass}`}
            >
              <span>Get started</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className={`lg:hidden w-9 h-9 rounded-xl border flex items-center justify-center transition-colors duration-200 ${
                zoneDark.actions
                  ? 'border-white/25 bg-white/10 text-[#f8f3eb]'
                  : 'border-[#e6e3dc] bg-[#f8f3eb] text-[#080331]'
              }`}
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Panel */}
        {mobileMenuOpen && (
          <div className="lg:hidden mt-2 bg-white rounded-2xl border border-[#e6e3dc] shadow-[0_18px_40px_rgba(75,68,57,0.14)] p-4 sm:p-5 space-y-3 max-h-[80vh] overflow-y-auto">
            {isCorePortal ? (
              <>
                {/* Products accordion */}
                <div className="border-b border-[#efeeeb] pb-2">
                  <button
                    type="button"
                    onClick={() =>
                      setMobileExpanded((cur) => (cur === 'features' ? null : 'features'))
                    }
                    className="w-full flex items-center justify-between py-2 text-sm font-semibold text-[#080331]"
                  >
                    <span>Products</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        mobileExpanded === 'features' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {mobileExpanded === 'features' && (
                    <div className="grid grid-cols-1 gap-1.5 pt-2 pb-2">
                      <Link
                        href={resolvePortalHref(activeSurface, '/features', activeSurface, mounted)}
                        className="px-3 py-2 rounded-xl bg-[#f8f3eb] text-xs font-semibold text-[#080331]"
                      >
                        Overview
                      </Link>
                      {activeFeatures.map((feat) => (
                        <Link
                          key={feat.slug}
                          href={resolvePortalHref(
                            activeSurface,
                            `/features/${feat.slug}`,
                            activeSurface,
                            mounted,
                          )}
                          className="px-3 py-2 rounded-xl bg-[#f8f3eb] text-xs font-medium text-[#080331]"
                        >
                          {feat.shortTitle}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                {/* Solutions accordion (Patient Only) */}
                {activeSurface === 'marketing' && (
                  <div className="border-b border-[#efeeeb] pb-2">
                    <button
                      type="button"
                      onClick={() =>
                        setMobileExpanded((cur) => (cur === 'solution' ? null : 'solution'))
                      }
                      className="w-full flex items-center justify-between py-2 text-sm font-semibold text-[#080331]"
                    >
                      <span>Solutions</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${
                          mobileExpanded === 'solution' ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {mobileExpanded === 'solution' && (
                      <div className="space-y-3 pt-2 pb-2">
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#4865ff] block">
                            Platforms
                          </span>
                          {alternateProducts.map((prod) => (
                            <Link
                              key={prod.surface}
                              href={resolvePortalHref(prod.surface, '/', activeSurface, mounted)}
                              className="block px-3 py-2 rounded-xl bg-[#f8f3eb] text-xs font-semibold text-[#080331]"
                            >
                              {prod.title}
                            </Link>
                          ))}
                        </div>
                        <div className="space-y-2">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17] block">
                            Specialties
                          </span>
                          <Link
                            href="/specialties"
                            className="block px-3 py-2 rounded-xl bg-[#e1f4df]/60 text-xs font-semibold text-[#080331]"
                          >
                            Overview
                          </Link>
                          {CLINICIAN_SPECIALTY_SECTIONS.map((section) => (
                            <div key={section.key} className="space-y-1 pt-1">
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#747679] block px-1">
                                {section.title}
                              </span>
                              <div className="grid grid-cols-1 gap-1">
                                {section.items.map((spec) => (
                                  <Link
                                    key={spec.slug}
                                    href={`/specialties/${spec.slug}`}
                                    className="px-3 py-1.5 rounded-lg bg-[#f8f3eb]/70 text-xs font-medium text-[#080331]"
                                  >
                                    {spec.shortTitle}
                                  </Link>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* How it works accordion (Doctor & Partner Only) */}
                {(activeSurface === 'doctor' || activeSurface === 'partner') && (
                  <div className="border-b border-[#efeeeb] pb-2">
                    <button
                      type="button"
                      onClick={() =>
                        setMobileExpanded((cur) =>
                          cur === 'how-it-works' ? null : 'how-it-works',
                        )
                      }
                      className="w-full flex items-center justify-between py-2 text-sm font-semibold text-[#080331]"
                    >
                      <span>How it works</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${
                          mobileExpanded === 'how-it-works' ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {mobileExpanded === 'how-it-works' && (
                      <div className="grid grid-cols-1 gap-1.5 pt-2 pb-2">
                        {howItWorksItems.map((item) => (
                          <Link
                            key={item.subPath}
                            href={resolvePortalHref(
                              activeSurface,
                              item.subPath,
                              activeSurface,
                              mounted,
                            )}
                            className="px-3 py-2 rounded-xl bg-[#f8f3eb] text-xs font-medium text-[#080331]"
                          >
                            {item.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Resources accordion */}
                <div className="border-b border-[#efeeeb] pb-2">
                  <button
                    type="button"
                    onClick={() =>
                      setMobileExpanded((cur) => (cur === 'resources' ? null : 'resources'))
                    }
                    className="w-full flex items-center justify-between py-2 text-sm font-semibold text-[#080331]"
                  >
                    <span>Resources</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        mobileExpanded === 'resources' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                    {mobileExpanded === 'resources' && (
                    <div className="grid grid-cols-1 gap-1.5 pt-2 pb-2">
                      {RESOURCE_LINKS.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.key}
                            href={resolveResourceHref(item)}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#f8f3eb] text-xs font-medium text-[#080331]"
                          >
                            <Icon className="w-3.5 h-3.5 text-[#0f3e17] shrink-0" />
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Pricing link (Patient Only) */}
                {activeSurface === 'marketing' && (
                  <Link
                    href="/pricing"
                    className="block py-2 text-sm font-semibold text-[#080331] border-b border-[#efeeeb]"
                  >
                    Pricing
                  </Link>
                )}
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {SUPPORTING_NAV[activeSurface as 'help' | 'blog' | 'legal'].map((item) => (
                  <Link
                    key={item.label}
                    href={resolvePortalHref(activeSurface, item.subPath, activeSurface, mounted)}
                    className="px-3 py-2 rounded-xl bg-[#f8f3eb] text-xs font-semibold text-[#080331]"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}

            <div className="pt-2 grid grid-cols-2 gap-2">
              <Link
                href={loginHref}
                className="text-center py-2.5 rounded-xl border border-[#080331]/20 text-xs font-semibold text-[#080331]"
              >
                Login
              </Link>
              <Link
                href={getStartedHref}
                className={`text-center py-2.5 rounded-xl text-xs font-semibold ${getStartedBtnClass}`}
              >
                Get started
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
