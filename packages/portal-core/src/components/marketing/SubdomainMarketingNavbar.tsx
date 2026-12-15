'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Globe,
  HelpCircle,
  Menu,
  X,
} from 'lucide-react';
import { PortalSurface, resolvePortalHref } from '@manga/portal-core/lib/domains';
import { trackMarketingEvent } from '@manga/portal-core/lib/analytics';

export type MarketingSurface = 'marketing' | 'doctor' | 'partner' | 'help' | 'blog' | 'legal';

interface NavItem {
  label: string;
  subPath: string;
}

const PORTAL_SWITCHER_ITEMS: Array<{
  surface: PortalSurface;
  label: string;
  desc: string;
}> = [
  { surface: 'marketing', label: 'Patients & Public', desc: 'Instant lobby & scheduled visits' },
  { surface: 'doctor', label: 'Doctors, Therapists & Locums', desc: 'MDCN practice & SOAP EHR' },
  { surface: 'partner', label: 'Pharmacies, Labs & Referrals', desc: 'PAT-XXXX order verification' },
  { surface: 'help', label: 'Help Centre', desc: 'Guides & billing assistance' },
  { surface: 'blog', label: 'Clinical Journal & Blog', desc: 'Physician-authored articles' },
  { surface: 'legal', label: 'NDPR & Legal Hub', desc: 'NDPA, Consent & Safety policies' },
];

const NAV_CONFIG: Record<MarketingSurface, NavItem[]> = {
  marketing: [
    { label: 'How It Works', subPath: '/how-it-works' },
    { label: 'Features', subPath: '/features' },
    { label: 'Pricing', subPath: '/pricing' },
    { label: 'About', subPath: '/about' },
    { label: 'Contact', subPath: '/contact' },
  ],
  doctor: [
    { label: 'How It Works', subPath: '/how-it-works' },
    { label: 'Requirements', subPath: '/requirements' },
    { label: 'Earnings', subPath: '/earnings' },
    { label: 'Features', subPath: '/features' },
    { label: 'FAQ', subPath: '/faq' },
  ],
  partner: [
    { label: 'How It Works', subPath: '/how-it-works' },
    { label: 'Onboarding', subPath: '/onboarding' },
    { label: 'Compliance', subPath: '/compliance' },
    { label: 'Features', subPath: '/features' },
    { label: 'Pricing', subPath: '/pricing' },
  ],
  help: [
    { label: 'Search Hub', subPath: '/' },
    { label: 'Patients', subPath: '/patients' },
    { label: 'Doctors & Locums', subPath: '/doctors' },
    { label: 'Partners', subPath: '/partners' },
    { label: 'Contact Support', subPath: '/contact' },
  ],
  blog: [
    { label: 'All Articles', subPath: '/' },
    { label: 'Patient Guides', subPath: '/?cat=patient' },
    { label: 'Mental Health', subPath: '/?cat=therapy' },
    { label: 'Clinician Journal', subPath: '/?cat=clinical' },
  ],
  legal: [
    { label: 'Overview', subPath: '/' },
    { label: 'Terms', subPath: '/terms' },
    { label: 'NDPR Privacy', subPath: '/ndpr-privacy' },
    { label: 'Consent', subPath: '/telemedicine-consent' },
    { label: 'Emergency', subPath: '/emergency-disclaimer' },
  ],
};

const SUBTITLE_MAP: Record<MarketingSurface, string> = {
  marketing: 'Clinical Telemedicine',
  doctor: 'For Clinicians & Locums',
  partner: 'Partner Fulfillment Network',
  help: 'Help Centre',
  blog: 'Clinical Journal',
  legal: 'NDPR & Legal Hub',
};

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
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-4">
          {roleLinks.map((item) => {
            const isCurrent = activeSurface === item.surface;
            return (
              <Link
                key={item.surface}
                href={resolvePortalHref(item.surface, '/', activeSurface, mounted)}
                onClick={() =>
                  !isCurrent &&
                  trackMarketingEvent('cross_portal_nav', {
                    from_surface: activeSurface,
                    to_surface: item.surface,
                    placement: 'top_bar',
                  })
                }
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
            onClick={() =>
              trackMarketingEvent('cross_portal_nav', {
                from_surface: activeSurface,
                to_surface: 'help',
                placement: 'top_bar',
              })
            }
            className={`hover:text-white inline-flex items-center gap-1 ${
              activeSurface === 'help' ? 'text-[#31ce01] font-semibold' : ''
            }`}
          >
            <HelpCircle className="w-3 h-3" />
            <span>Help Centre</span>
          </Link>
          <Link
            href={resolvePortalHref('blog', '/', activeSurface, mounted)}
            onClick={() =>
              trackMarketingEvent('cross_portal_nav', {
                from_surface: activeSurface,
                to_surface: 'blog',
                placement: 'top_bar',
              })
            }
            className={`hover:text-white inline-flex items-center gap-1 ${
              activeSurface === 'blog' ? 'text-[#31ce01] font-semibold' : ''
            }`}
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

export function SubdomainMarketingNavbar({ activeSurface }: { activeSurface: MarketingSurface }) {
  const pathname = usePathname() || '/';
  const [mounted, setMounted] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setSwitcherOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!switcherOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSwitcherOpen(false);
    };
    const onMouseDown = (e: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [switcherOpen]);

  const homeHref = resolvePortalHref(activeSurface, '/', activeSurface, mounted);
  const navItems = NAV_CONFIG[activeSurface];

  return (
    <header className="sticky top-3 z-40 px-4 md:px-8 py-2">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white/95 backdrop-blur-md border border-[#efeeeb] rounded-full px-4 sm:px-5 py-2.5 sm:py-3 shadow-[0_8px_24px_rgba(75,68,57,0.08)] flex items-center justify-between gap-3">
          <Link href={homeHref} className="flex items-center gap-2.5 sm:gap-3 shrink-0 group">
            <div className="w-9 h-9 rounded-full bg-[#0a3922] flex items-center justify-center text-[#e1f4df] font-serif text-lg group-hover:scale-105 transition-transform">
              M
            </div>
            <div>
              <span className="font-serif text-base sm:text-xl tracking-tight text-[#080331] leading-none block font-normal">
                MANGA HEALTHCARE
              </span>
              <span className="text-[10px] uppercase tracking-[0.12em] text-[#0f3e17] font-semibold block mt-0.5">
                {SUBTITLE_MAP[activeSurface]}
              </span>
            </div>
          </Link>

          <nav
            aria-label="Primary Subdomain Navigation"
            className="hidden lg:flex items-center gap-4 text-[11px] font-semibold uppercase tracking-wider text-[#747679]"
          >
            {navItems.map((item) => {
              const resolved = resolvePortalHref(activeSurface, item.subPath, activeSurface, mounted);
              const isActive =
                pathname === item.subPath ||
                (item.subPath !== '/' && pathname.startsWith(item.subPath.split('?')[0] || item.subPath));
              return (
                <Link
                  key={item.label}
                  href={resolved}
                  className={`transition-colors py-1 whitespace-nowrap ${
                    isActive
                      ? 'text-[#0a3922] border-b-2 border-[#0a3922]'
                      : 'hover:text-[#0a3922]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {/* Cross-Portal Switcher */}
            <div ref={switcherRef} className="relative hidden md:block">
              <button
                type="button"
                aria-expanded={switcherOpen}
                aria-label="Switch Portal"
                onClick={() => setSwitcherOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#080331] bg-[#f8f3eb] hover:bg-[#e1f4df] border border-[#efeeeb] px-3.5 py-2 rounded-full transition cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-[#0f3e17]" />
                <span>Switch Portal</span>
                <ChevronDown
                  className={`w-3 h-3 transition-transform ${switcherOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {switcherOpen && (
                <div
                  role="menu"
                  aria-label="Manga Healthcare Portal Switcher"
                  className="absolute right-0 top-11 z-50 w-72 rounded-2xl bg-white border border-[#efeeeb] shadow-[0_16px_36px_rgba(75,68,57,0.14)] p-2 space-y-1"
                >
                  {PORTAL_SWITCHER_ITEMS.map((entry) => {
                    const isCurrent = entry.surface === activeSurface;
                    return (
                      <Link
                        key={entry.surface}
                        href={resolvePortalHref(entry.surface, '/', activeSurface, mounted)}
                        onClick={() => {
                          setSwitcherOpen(false);
                          trackMarketingEvent('cross_portal_nav', {
                            from_surface: activeSurface,
                            to_surface: entry.surface,
                            placement: 'portal_switcher',
                          });
                        }}
                        className={`block px-3.5 py-2.5 rounded-xl transition ${
                          isCurrent
                            ? 'bg-[#e1f4df] text-[#0f3e17]'
                            : 'hover:bg-[#f8f3eb] text-[#080331]'
                        }`}
                      >
                        <strong className="text-xs font-semibold block">{entry.label}</strong>
                        <span className="text-[11px] text-[#747679] block">{entry.desc}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {activeSurface === 'doctor' ? (
              <>
                <Link
                  href={resolvePortalHref('doctor', '/auth', activeSurface, mounted)}
                  onClick={() =>
                    trackMarketingEvent('cta_click', { surface: 'doctor', action: 'login', placement: 'navbar' })
                  }
                  className="hidden sm:inline-flex text-xs font-semibold text-[#080331] border border-[#080331]/20 px-4 py-2 rounded-full hover:bg-neutral-50 transition"
                >
                  Practitioner Login
                </Link>
                <Link
                  href={resolvePortalHref('doctor', '/auth?mode=apply', activeSurface, mounted)}
                  onClick={() =>
                    trackMarketingEvent('begin_onboarding', { surface: 'doctor', placement: 'navbar' })
                  }
                  className="hidden sm:inline-flex bg-[#4865ff] text-white px-4 sm:px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:brightness-105 transition shadow-[0_8px_20px_rgba(72,101,255,0.22)] items-center gap-1.5"
                >
                  <span>Apply as a Clinician</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            ) : activeSurface === 'partner' ? (
              <>
                <Link
                  href={resolvePortalHref('partner', '/auth', activeSurface, mounted)}
                  onClick={() =>
                    trackMarketingEvent('cta_click', { surface: 'partner', action: 'login', placement: 'navbar' })
                  }
                  className="hidden sm:inline-flex text-xs font-semibold text-[#080331] border border-[#080331]/20 px-4 py-2 rounded-full hover:bg-neutral-50 transition"
                >
                  Partner Login
                </Link>
                <Link
                  href={resolvePortalHref('partner', '/onboarding', activeSurface, mounted)}
                  onClick={() =>
                    trackMarketingEvent('begin_onboarding', { surface: 'partner', placement: 'navbar' })
                  }
                  className="hidden sm:inline-flex bg-[#0f3e17] text-[#fffefc] px-4 sm:px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#0a3922] transition items-center gap-1.5"
                >
                  <span>Partner With Us</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            ) : (
              <>
                <Link
                  href={resolvePortalHref('patient', '/auth', activeSurface, mounted)}
                  onClick={() =>
                    trackMarketingEvent('cta_click', { surface: 'marketing', action: 'login', placement: 'navbar' })
                  }
                  className="hidden sm:inline-flex text-xs font-semibold text-[#080331] border border-[#080331]/20 px-4 py-2 rounded-full hover:bg-neutral-50 transition"
                >
                  Sign In
                </Link>
                <Link
                  href={resolvePortalHref('patient', '/auth?intent=instant', activeSurface, mounted)}
                  onClick={() =>
                    trackMarketingEvent('begin_onboarding', { surface: 'marketing', intent: 'instant', placement: 'navbar' })
                  }
                  className="bg-[#ff643b] text-white px-4 sm:px-5 py-2.5 rounded-full text-[11px] sm:text-xs font-semibold uppercase tracking-wider hover:brightness-105 transition shadow-[0_8px_20px_rgba(255,100,59,0.28)] inline-flex items-center gap-1.5"
                >
                  <span>Talk to a Doctor Now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}

            {/* Mobile Drawer Trigger */}
            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden w-9 h-9 rounded-full border border-[#efeeeb] bg-[#f8f3eb] flex items-center justify-center text-[#080331]"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden mt-2 bg-white rounded-3xl border border-[#efeeeb] shadow-[0_18px_40px_rgba(75,68,57,0.14)] p-5 space-y-5">
            <div className="space-y-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#747679] block">
                {SUBTITLE_MAP[activeSurface]} Pages
              </span>
              <div className="grid grid-cols-2 gap-2">
                {navItems.map((item) => (
                  <Link
                    key={item.label}
                    href={resolvePortalHref(activeSurface, item.subPath, activeSurface, mounted)}
                    className="px-3.5 py-2.5 rounded-xl bg-[#f8f3eb] text-xs font-semibold text-[#080331] hover:bg-[#e1f4df]"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#efeeeb]">
              <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#747679] block">
                Switch Manga Portal
              </span>
              <div className="grid grid-cols-1 gap-1.5">
                {PORTAL_SWITCHER_ITEMS.map((entry) => (
                  <Link
                    key={entry.surface}
                    href={resolvePortalHref(entry.surface, '/', activeSurface, mounted)}
                    onClick={() =>
                      trackMarketingEvent('cross_portal_nav', {
                        from_surface: activeSurface,
                        to_surface: entry.surface,
                        placement: 'mobile_drawer',
                      })
                    }
                    className={`px-3.5 py-2 rounded-xl text-xs font-medium flex items-center justify-between ${
                      entry.surface === activeSurface
                        ? 'bg-[#e1f4df] text-[#0f3e17] font-semibold'
                        : 'hover:bg-[#f8f3eb] text-[#080331]'
                    }`}
                  >
                    <span>{entry.label}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-60" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-[#efeeeb] flex flex-col gap-2">
              <Link
                href={resolvePortalHref(
                  activeSurface === 'doctor'
                    ? 'doctor'
                    : activeSurface === 'partner'
                    ? 'partner'
                    : 'patient',
                  '/auth',
                  activeSurface,
                  mounted,
                )}
                className="w-full text-center py-2.5 rounded-full border border-[#080331]/20 text-xs font-semibold text-[#080331]"
              >
                Sign In to Portal
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
