'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Facebook,
  Instagram,
  Linkedin,
  Lock,
  PhoneCall,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Twitter,
} from 'lucide-react';
import { type PortalSurface, resolvePortalHref } from '@manga/portal-core/lib/domains';
import { trackMarketingEvent } from '@manga/portal-core/lib/analytics';
import { authorizedApiFetch } from '@manga/portal-core/lib/api-client';
import type { MarketingSurface } from './SubdomainMarketingNavbar';

interface FooterCtaConfig {
  heading: string;
  subtext: string;
  primaryLabel: string;
  primarySurface: PortalSurface;
  primaryPath: string;
  primaryAction: string;
  primaryBtnClass: string;
  secondaryLabel: string;
  secondarySurface: PortalSurface;
  secondaryPath: string;
}

const SURFACE_SUBTITLES: Record<MarketingSurface, string> = {
  marketing: 'Patient Care • Nigeria',
  doctor: 'Doctors, Therapists & Locums',
  partner: 'Pharmacies, Labs & Hospitals',
  help: 'Help & Support Centre',
  blog: 'Clinical Journal',
  legal: 'NDPR & Legal Hub',
};

const SURFACE_CTAS: Record<MarketingSurface, FooterCtaConfig> = {
  marketing: {
    heading: 'Speak with a licensed Nigerian clinician today.',
    subtext:
      'Sign up in under a minute, clear the mandatory 8-point safety check, and consult via Video, Audio, or Chat from your anywhere.',
    primaryLabel: 'Talk to a Doctor Now',
    primarySurface: 'patient',
    primaryPath: '/auth?flow=signup&intent=instant',
    primaryAction: 'talk_to_doctor_footer',
    primaryBtnClass: 'bg-[#ff643b] hover:bg-[#e8532c] text-white',
    secondaryLabel: 'Review Readiness Checklist',
    secondarySurface: 'marketing',
    secondaryPath: '/getting-started',
  },
  doctor: {
    heading: 'Ready to join Manga’s verified clinician network?',
    subtext:
      'Consult triage-cleared patients on your schedule, chart structured SOAP notes with 1-click PDF prescriptions, and receive biweekly NUBAN payouts.',
    primaryLabel: 'Apply as a Clinician',
    primarySurface: 'doctor',
    primaryPath: '/auth?mode=apply',
    primaryAction: 'apply_clinician_footer',
    primaryBtnClass: 'bg-[#4865ff] hover:bg-[#3552eb] text-white',
    secondaryLabel: 'Review Credential Checklist',
    secondarySurface: 'doctor',
    secondaryPath: '/requirements',
  },
  partner: {
    heading: 'Connect your facility to verified digital prescriptions.',
    subtext:
      'Verify authentic prescriptions, diagnostic lab orders, and referrals in seconds using one Patient ID (PAT-XXXX) at zero Beta software cost.',
    primaryLabel: 'Partner With Us',
    primarySurface: 'partner',
    primaryPath: '/auth?flow=signup',
    primaryAction: 'partner_signup_footer',
    primaryBtnClass: 'bg-[#0a3922] hover:bg-[#0f3e17] text-white',
    secondaryLabel: 'Check Accreditation Docs',
    secondarySurface: 'partner',
    secondaryPath: '/requirements',
  },
  help: {
    heading: 'Still need help with care, onboarding, or fulfillment?',
    subtext:
      'Start a safety-screened consultation directly or reach our operations desk for account, verification, and billing support.',
    primaryLabel: 'Open Support Ticket',
    primarySurface: 'help',
    primaryPath: '/contact',
    primaryAction: 'help_ticket_footer',
    primaryBtnClass: 'bg-[#ff643b] hover:bg-[#e8532c] text-white',
    secondaryLabel: 'Go to Patient Care',
    secondarySurface: 'marketing',
    secondaryPath: '/',
  },
  blog: {
    heading: 'Put clinical insight into calm, licensed care.',
    subtext:
      'Connect directly with MDCN-verified doctors, psychiatrists, counsellors, and clinical psychologists in your browser—no app download required.',
    primaryLabel: 'Talk to a Doctor Now',
    primarySurface: 'patient',
    primaryPath: '/auth?flow=signup&intent=instant',
    primaryAction: 'blog_talk_to_doctor_footer',
    primaryBtnClass: 'bg-[#ff643b] hover:bg-[#e8532c] text-white',
    secondaryLabel: 'Explore Patient Features',
    secondarySurface: 'marketing',
    secondaryPath: '/features',
  },
  legal: {
    heading: 'Questions about NDPA privacy or clinical compliance?',
    subtext:
      'Review our full regulatory documentation or return to Manga Healthcare to start a consent-verified, safety-screened consultation.',
    primaryLabel: 'Contact Data Protection Officer',
    primarySurface: 'help',
    primaryPath: '/contact',
    primaryAction: 'legal_dpo_footer',
    primaryBtnClass: 'bg-[#0a3922] hover:bg-[#0f3e17] text-white',
    secondaryLabel: 'Back to Patient Care',
    secondarySurface: 'marketing',
    secondaryPath: '/',
  },
};

const HATCH_RAIL_STYLE: React.CSSProperties = {
  backgroundImage:
    'repeating-linear-gradient(-45deg, transparent, transparent 5px, rgba(8,3,49,0.065) 5px, rgba(8,3,49,0.065) 6px)',
};

export function ComplianceFooter({
  activeSurface = 'marketing',
}: {
  activeSurface?: MarketingSurface;
}) {
  const [mounted, setMounted] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [newsletterMessage, setNewsletterMessage] = useState<string | null>(null);

  useEffect(() => setMounted(true), []);

  const cta = SURFACE_CTAS[activeSurface] ?? SURFACE_CTAS.marketing;

  const resolveLink = (surface: PortalSurface, subPath: string) =>
    resolvePortalHref(surface, subPath, activeSurface, mounted);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newsletterEmail.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setNewsletterStatus('error');
      setNewsletterMessage('Please enter a valid email address.');
      return;
    }

    setNewsletterStatus('loading');
    setNewsletterMessage(null);
    trackMarketingEvent('cta_click', {
      surface: activeSurface,
      action: 'newsletter_subscribe',
      placement: 'footer',
    });

    const res = await authorizedApiFetch('/api/v1/marketing/subscribe', {
      method: 'POST',
      body: JSON.stringify({
        email: trimmed,
        opted_in: true,
      }),
    });

    if (!res.ok) {
      setNewsletterStatus('error');
      setNewsletterMessage(res.errorMessage || 'Unable to subscribe right now. Please try again.');
      return;
    }

    setNewsletterStatus('success');
    setNewsletterMessage(res.data?.message || 'Subscribed to Manga Healthcare clinical updates.');
    setNewsletterEmail('');
  };

  return (
    <footer
      data-nav-theme="light"
      className="overflow-hidden bg-white text-[#080331] mt-auto border-t border-[#d8d5ce]"
    >
      {/* Band 1: Fused Miter-Style Architectural CTA Block */}
      <div className="mx-auto w-full flex border-b border-[#d8d5ce]">
        {/* Left Diagonal Hatch Rail */}
        <div
          aria-hidden="true"
          className="w-4 sm:w-6 md:w-8 flex-none border-r border-[#d8d5ce]"
          style={HATCH_RAIL_STYLE}
        />

        {/* Center Off-White CTA Stage with Isometric Geometric Corner Accents */}
        <div className="relative flex-1 overflow-hidden px-5 pt-16 pb-24 md:px-10 md:py-24 lg:py-28">
          {/* Left Isometric 3D Architectural Blocks SVG */}
          <div
            aria-hidden="true"
            className="hidden sm:block pointer-events-none select-none absolute bottom-0 left-0 w-[22%] max-w-[290px]"
          >
            <svg
              overflow="visible"
              preserveAspectRatio="xMidYMid slice"
              className="block h-auto w-full transform-gpu"
              viewBox="0 0 307 480"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <pattern
                  id="manga-footer-dots-left"
                  patternUnits="userSpaceOnUse"
                  width="12"
                  height="12"
                >
                  <circle cx="2" cy="2" r="1.1" fill="#080331" fillOpacity="0.08" />
                </pattern>
              </defs>
              <path
                d="M305 360V80L106 190L-8 253L134 332L134 480L305 360Z"
                fill="#FFFFFF"
              />
              <path
                d="M305 360V80L106 190L-8 253L134 332L134 480L305 360Z"
                fill="url(#manga-footer-dots-left)"
              />
              <path
                d="M305 360V80L106 190L-8 253L134 332L134 480L305 360Z"
                stroke="#D4CFC4"
                strokeWidth="1.35"
                strokeMiterlimit="10"
              />
              <path
                d="M-240 205L134 6L305 80L-8 253L134 332L21 395L-64 348L-240 205Z"
                fill="#FFFFFF"
                stroke="#D4CFC4"
                strokeWidth="1.35"
                strokeMiterlimit="10"
              />
              <path
                d="M134 332L134 500L21 560L21 395L134 332Z"
                fill="#F2ECE1"
                stroke="#D4CFC4"
                strokeWidth="1.35"
                strokeMiterlimit="10"
              />
            </svg>
          </div>

          {/* Right Isometric 3D Architectural Blocks SVG */}
          <div
            aria-hidden="true"
            className="hidden sm:block pointer-events-none select-none absolute bottom-0 right-0 w-[22%] max-w-[290px]"
          >
            <svg
              overflow="visible"
              preserveAspectRatio="xMidYMid slice"
              className="block h-auto w-full transform-gpu"
              viewBox="0 0 308 480"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <pattern
                  id="manga-footer-dots-right"
                  patternUnits="userSpaceOnUse"
                  width="12"
                  height="12"
                >
                  <circle cx="2" cy="2" r="1.1" fill="#080331" fillOpacity="0.08" />
                </pattern>
              </defs>
              <path
                d="M2 365V105L201 215L315 278L173 357L173 495L2 365Z"
                fill="#F2ECE1"
              />
              <path
                d="M2 365V105L201 215L315 278L173 357L173 495L2 365Z"
                fill="url(#manga-footer-dots-right)"
              />
              <path
                d="M2 365V105L201 215L315 278L173 357L173 495L2 365Z"
                stroke="#D4CFC4"
                strokeWidth="1.35"
                strokeMiterlimit="10"
              />
              <path
                d="M540 240L173 16L2 105L315 278L173 357L286 420L372 372L540 240Z"
                fill="#FFFFFF"
                stroke="#D4CFC4"
                strokeWidth="1.35"
                strokeMiterlimit="10"
              />
              <path
                d="M173 357L173 510L286 570L286 420L173 357Z"
                fill="#FFFFFF"
                stroke="#D4CFC4"
                strokeWidth="1.35"
                strokeMiterlimit="10"
              />
            </svg>
          </div>

          {/* Centered CTA Copy & Action Buttons */}
          <div className="relative z-10 mx-auto max-w-[690px] text-center space-y-6">
            <h2 className="font-serif text-3xl sm:text-5xl lg:text-[54px] text-[#080331] font-normal leading-[1.06] tracking-[-0.03em]">
              {cta.heading}
            </h2>
            <p className="mx-auto max-w-[560px] text-sm sm:text-[17px] text-[#222326]/70 leading-[1.5]">
              {cta.subtext}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={resolveLink(cta.primarySurface, cta.primaryPath)}
                onClick={() =>
                  trackMarketingEvent('begin_onboarding', {
                    surface: activeSurface,
                    action: cta.primaryAction,
                    placement: 'footer_cta',
                  })
                }
                className={`inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-lg text-sm font-semibold transition shadow-[0_10px_24px_rgba(8,3,49,0.1)] ${cta.primaryBtnClass}`}
              >
                <span>{cta.primaryLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              {/* <Link
                href={resolveLink(cta.secondarySurface, cta.secondaryPath)}
                onClick={() =>
                  trackMarketingEvent('cta_click', {
                    surface: activeSurface,
                    action: 'secondary_footer_cta',
                    placement: 'footer_cta',
                  })
                }
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-white border border-[#d8d5ce] text-[#080331] text-sm font-semibold hover:bg-[#efeeeb]/70 transition"
              >
                <span>{cta.secondaryLabel}</span>
              </Link> */}
            </div>
          </div>
        </div>

        {/* Right Diagonal Hatch Rail */}
        <div
          aria-hidden="true"
          className="w-4 sm:w-6 md:w-8 flex-none border-l border-[#d8d5ce]"
          style={HATCH_RAIL_STYLE}
        />
      </div>

      {/* Band 2: Brand & Social Squares */}
      <div className="max-w- w-full mx-auto border-x border-dashed border-[#d8d5ce] border-b border-solid border-b-[#d8d5ce] px-6 sm:px-8 lg:px-12 py-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left Column: Logo & 2x2 Governance Trust Badges */}
          <div className="flex flex-col justify-between gap-10">
            <Link
              href={resolveLink(activeSurface, '/')}
              className="inline-flex items-center gap-3 w-fit group"
            >
              <div className="w-10 h-10 rounded-xl bg-[#0a3922] text-[#e1f4df] flex items-center justify-center font-serif text-xl group-hover:scale-105 transition">
                M
              </div>
              <div className="leading-tight">
                <span className="font-serif text-xl tracking-tight text-[#080331] block">
                  Manga Healthcare
                </span>
                {/* <span className="text-[11px] font-medium text-[#0f3e17] block">
                  {SURFACE_SUBTITLES[activeSurface]}
                </span> */}
              </div>
            </Link>

            {/* <div className="grid grid-cols-2 gap-3.5">
              <div className="border border-[#e6e3dc] bg-[#f8f3eb]/55 p-3.5 space-y-1.5">
                <Lock className="w-4 h-4 text-[#4865ff]" />
                <strong className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#080331] block">
                  NDPA / NDPR
                </strong>
                <span className="text-[11px] text-[#5a5c63] leading-snug block">
                  Encrypted &amp; Audit Logged
                </span>
              </div>

              <div className="border border-[#e6e3dc] bg-[#f8f3eb]/55 p-3.5 space-y-1.5">
                <ShieldCheck className="w-4 h-4 text-[#0f3e17]" />
                <strong className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#080331] block">
                  MDCN &amp; Board
                </strong>
                <span className="text-[11px] text-[#5a5c63] leading-snug block">
                  Verified Clinicians
                </span>
              </div>

              <div className="border border-[#e6e3dc] bg-[#f8f3eb]/55 p-3.5 space-y-1.5">
                <Building2 className="w-4 h-4 text-[#0a3922]" />
                <strong className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#080331] block">
                  PCN &amp; MLSCN
                </strong>
                <span className="text-[11px] text-[#5a5c63] leading-snug block">
                  Accredited Partners
                </span>
              </div>

              <div className="border border-[#e6e3dc] bg-[#ffede8]/65 p-3.5 space-y-1.5">
                <ShieldAlert className="w-4 h-4 text-[#ff643b]" />
                <strong className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#080331] block">
                  112 / 767 Gate
                </strong>
                <span className="text-[11px] text-[#5a5c63] leading-snug block">
                  Pre-Payment Safety Triage
                </span>
              </div>
            </div> */}
          </div>
          
          {/* Right Column: Social Media icons */}
          <div className="flex items-center gap-3">
            {[
              { label: 'LinkedIn', href: 'https://www.linkedin.com', Icon: Linkedin },
              { label: 'X', href: 'https://x.com', Icon: Twitter },
              { label: 'Instagram', href: 'https://www.instagram.com', Icon: Instagram },
              { label: 'Facebook', href: 'https://www.facebook.com', Icon: Facebook },
            ].map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${label} (opens in new tab)`}
                className="w-9 h-9 border border-[#d8d5ce] rounded-full flex items-center justify-center text-[#222326]/85 hover:bg-[#0a3922] hover:border-[#0a3922] hover:text-white transition"
              >
                <Icon className="w-4 h-4" />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Band 3: Clinical Dispatch Newsletter Row & Multi-Column Navigation Grid */}
      <div className="max-w-[1380px] mx-auto border-b border-solid border-b-[#d8d5ce]">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: 4-Column Multi-Subdomain Navigation */}
          <nav
            aria-label="Footer Navigation"
            className="lg:col-span-8 p-6 sm:p-8 lg:p-12 grid grid-cols-2 sm:grid-cols-4 gap-8 text-[14px] border-x border-dashed border-[#d8d5ce]"
          >
            {/* Col 1: Portals & Platform */}
            <div className="space-y-4">
              <strong className="text-[11px] uppercase tracking-[0.1em] font-semibold text-[#080331]/45 block">
                Platform
              </strong>
              <ul className="space-y-3 text-[#080331]/85">
                {/* <li>
                  <Link href={resolveLink('marketing', '/')} className="hover:text-[#ff643b] transition-colors">
                    Patient Care
                  </Link>
                </li> */}
                <li>
                  <Link href={resolveLink('doctor', '/')} className="hover:text-[#ff643b] transition-colors">
                    For Doctors
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('partner', '/')} className="hover:text-[#ff643b] transition-colors">
                    For Partner Network
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('marketing', '/features')} className="hover:text-[#ff643b] transition-colors">
                    Features
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('marketing', '/how-it-works')} className="hover:text-[#ff643b] transition-colors">
                    How It Works
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('marketing', '/pricing')} className="hover:text-[#ff643b] transition-colors">
                    Pricing
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('patient', '/auth?flow=signup&intent=instant')} className="hover:text-[#ff643b] transition-colors">
                    Get Started
                  </Link>
                </li>
              </ul>
            </div>

            {/* Col 2: Specialties */}
            <div className="space-y-4">
              <strong className="text-[11px] uppercase tracking-[0.1em] font-semibold text-[#080331]/45 block">
                Specialties
              </strong>
              <ul className="space-y-3 text-[#080331]/85">
                <li>
                  <Link href={resolveLink('marketing', '/specialties/general-practitioner')} className="hover:text-[#ff643b] transition-colors">
                    General Practitioner
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('marketing', '/specialties/psychiatrist')} className="hover:text-[#ff643b] transition-colors">
                    Psychiatrist
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('marketing', '/specialties/counsellor')} className="hover:text-[#ff643b] transition-colors">
                    Counsellor
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('marketing', '/specialties/clinical-psychologist')} className="hover:text-[#ff643b] transition-colors">
                    Clinical Psychologist
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('marketing', '/specialties/retail-pharmacy')} className="hover:text-[#ff643b] transition-colors">
                    Retail Pharmacy
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('marketing', '/specialties/diagnostic-laboratory')} className="hover:text-[#ff643b] transition-colors">
                    Diagnostic Laboratory
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('marketing', '/specialties/radiology-center')} className="hover:text-[#ff643b] transition-colors">
                    Radiology Center
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('marketing', '/specialties/referral-hospital')} className="hover:text-[#ff643b] transition-colors">
                    Referral Hospital
                  </Link>
                </li>
              </ul>
            </div>

            {/* Col 3: Resources & Company */}
            <div className="space-y-4">
              <strong className="text-[11px] uppercase tracking-[0.1em] font-semibold text-[#080331]/45 block">
                Resources
              </strong>
              <ul className="space-y-3 text-[#080331]/85">
                <li>
                  <Link href={resolveLink('marketing', '/about')} className="hover:text-[#ff643b] transition-colors">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('help', '/')} className="hover:text-[#ff643b] transition-colors">
                    Help Centre
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('blog', '/')} className="hover:text-[#ff643b] transition-colors">
                    Clinical Blog
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('marketing', '/faq')} className="hover:text-[#ff643b] transition-colors">
                    FAQs
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('marketing', '/careers')} className="hover:text-[#ff643b] transition-colors">
                    Careers
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('marketing', '/contact')} className="hover:text-[#ff643b] transition-colors">
                    Contact Support
                  </Link>
                </li>
              </ul>
            </div>

            {/* Col 4: Legal & Governance */}
            <div className="space-y-4">
              <strong className="text-[11px] uppercase tracking-[0.1em] font-semibold text-[#080331]/45 inline-flex items-center gap-1">
                {/* <Scale className="w-3.5 h-3.5 text-[#0f3e17]" /> */}
                <span>Legal</span>
              </strong>
              <ul className="space-y-3 text-[#080331]/85">
                <li>
                  <Link href={resolveLink('legal', '/terms')} className="hover:text-[#ff643b] transition-colors">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('legal', '/ndpr-privacy')} className="hover:text-[#ff643b] transition-colors">
                    NDPA / NDPR Privacy
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('legal', '/telemedicine-consent')} className="hover:text-[#ff643b] transition-colors">
                    Telemedicine Consent
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('legal', '/emergency-disclaimer')} className="hover:text-[#ff643b] transition-colors">
                    Emergency Disclaimer
                  </Link>
                </li>
                <li>
                  <Link href={resolveLink('legal', '/clinician-compliance')} className="hover:text-[#ff643b] transition-colors">
                    MDCN Compliance
                  </Link>
                </li>
              </ul>
            </div>
          </nav>
          
          {/* Right Column: Clinical Dispatch Newsletter Row */}
          <div className=" flex flex-col sm:items-start gap-4 flex-1 lg:col-span-4 p-6 sm:px-6 lp:py-8 lg:px-8 lg:py-12 gap-4"
            >
              <span className="font-serif text-lg text-[#080331] font-normal whitespace-nowrap">
                Get clinical &amp; health updates from Manga
              </span>
              <form
                onSubmit={handleNewsletterSubmit}
                className="flex flex-col gap-1.5 w-full sm:max-w-[400px]"
              >
                <div className="flex items-stretch">
                  <input
                    type="email"
                    value={newsletterEmail}
                    onChange={(e) => {
                      setNewsletterEmail(e.target.value);
                      if (newsletterStatus !== 'idle') setNewsletterStatus('idle');
                    }}
                    placeholder="Enter your email address"
                    aria-label="Email address for clinical updates"
                    required
                    className="flex-1 min-w-0 px-3.5 py-2.5 text-sm bg-[#f8f3eb]/60 border border-[#d8d5ce] text-[#080331] placeholder:text-[#747679] focus:outline-none focus:border-[#0a3922]"
                  />
                  <button
                    type="submit"
                    disabled={newsletterStatus === 'loading'}
                    className="px-5 py-2.5 bg-[#0a3922] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#0f3e17] transition disabled:opacity-60 cursor-pointer shrink-0"
                  >
                    {newsletterStatus === 'loading' ? 'Sending...' : 'Subscribe'}
                  </button>
                </div>
                {newsletterMessage && (
                  <p
                    className={`text-[11px] flex items-center gap-1.5 ${
                      newsletterStatus === 'success' ? 'text-[#0f3e17]' : 'text-[#c93b18]'
                    }`}
                  >
                    {newsletterStatus === 'success' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{newsletterMessage}</span>
                  </p>
                )}
              </form>
              <span className="font-sans text-sm text-[#222326]/75">
                Subscribe to receive everyday wellness tips, preventive care checklists, and updates on new telemedicine services across Nigeria, delivered directly to your inbox without any medical jargon. 
              </span>
            </div>
        </div>
      </div>

      {/* Band 4: Mandatory Emergency & Regulatory Disclosures + Bottom Copyright Bar */}
      <div className="max-w-[1380px] mx-auto border-x border-dashed border-[#d8d5ce] px-6 sm:px-8 lg:px-12 py-7 space-y-6">
        <div
          role="region"
          aria-label="Emergency Medical Care Disclaimer"
          className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-6 border-b border-dashed border-[#d8d5ce]"
        >
          <div className="space-y-2.5 text-xs text-[#222326]/75 leading-relaxed">
            <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#ff643b] block">
              Emergency Medical Care Disclaimer
            </span>
            <p>
              Manga Healthcare is <strong>NOT</strong> an emergency medical service. If you or someone near you experiences chest pain or pressure, difficulty breathing, sudden weakness or slurred speech, uncontrolled bleeding, loss of consciousness or seizures, severe allergic reaction, suicidal crisis, or severe pregnancy pain/bleeding, call <strong>112</strong> or <strong>767</strong> or go to the nearest hospital emergency department immediately. No guaranteed cure claims; teleconsultations escalate to in-person referral whenever physical examination is required.
            </p>
            <p>
              All medical intake profiles, uploaded rash images, consultation notes, and{' '}
              <span className="font-mono">PAT-XXXX</span> partner lookups are encrypted in transit and at rest, gated by explicit patient consent, and permanently recorded in{' '}
              <span className="font-mono">audit_log</span> under Nigeria&apos;s NDPA / NDPR. Physicians and psychiatrists hold verified <strong>MDCN</strong> licenses; counsellors and clinical psychologists hold <strong>CPCN/CASSON</strong> or <strong>NACP/NPA</strong> credentials; partner facilities operate under <strong>PCN</strong>, <strong>MLSCN</strong>, and State MoH / HEFAMAA governance.
            </p>
          </div>

          {/* <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href="tel:112"
              onClick={() =>
                trackMarketingEvent('cta_click', {
                  surface: activeSurface,
                  action: 'emergency_112',
                  placement: 'footer',
                })
              }
              className="bg-[#ff643b] text-white px-4 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:brightness-110 transition inline-flex items-center gap-1.5"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Call 112</span>
            </a>
            <a
              href="tel:767"
              onClick={() =>
                trackMarketingEvent('cta_click', {
                  surface: activeSurface,
                  action: 'emergency_767',
                  placement: 'footer',
                })
              }
              className="bg-white text-[#080331] border border-[#d8d5ce] px-4 py-2.5 rounded-full text-xs font-semibold hover:bg-[#f8f3eb] transition inline-flex items-center gap-1.5"
            >
              <PhoneCall className="w-3.5 h-3.5 text-[#ff643b]" />
              <span>767 (Lagos EMS)</span>
            </a>
          </div> */}
        </div>

        {/* Bottom Copyright & Legal Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[13px] text-[#080331]/60">
          <div>© {new Date().getFullYear()} Manga Healthcare. All rights reserved.</div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link
              href={resolveLink('legal', '/ndpr-privacy')}
              className="hover:text-[#ff643b] transition-colors"
            >
              NDPA Privacy Policy
            </Link>
            <Link
              href={resolveLink('legal', '/terms')}
              className="hover:text-[#ff643b] transition-colors"
            >
              Terms of Service
            </Link>
            <Link
              href={resolveLink('legal', '/telemedicine-consent')}
              className="hover:text-[#ff643b] transition-colors"
            >
              Telemedicine Consent
            </Link>
            <Link
              href={resolveLink('legal', '/emergency-disclaimer')}
              className="hover:text-[#ff643b] transition-colors"
            >
              Emergency Disclaimer
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
