import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import {
  ALL_SPECIALTIES,
  CLINICIAN_SPECIALTIES,
  PARTNER_SPECIALTIES,
  type SpecialtyCatalogItem,
} from '@manga/portal-core/data/marketingCatalog';
import { InteractiveFAQAccordion } from './InteractiveFAQAccordion';
import { TrackedLink } from './TrackedLink';

export type SpecialtyViewerSurface = 'marketing' | 'doctor' | 'partner';

export function SpecialtyDetailView({
  specialty,
  viewerSurface,
}: {
  specialty: SpecialtyCatalogItem;
  viewerSurface: SpecialtyViewerSurface;
}) {
  const siblingPool =
    viewerSurface === 'doctor'
      ? CLINICIAN_SPECIALTIES
      : viewerSurface === 'partner'
      ? PARTNER_SPECIALTIES
      : ALL_SPECIALTIES;
  const siblings = siblingPool.filter((s) => s.slug !== specialty.slug);

  const isClinician = specialty.category === 'clinician';
  const heroTone = isClinician
    ? viewerSurface === 'doctor'
      ? 'bg-[#0a3922] text-white'
      : 'bg-[#e1f4df] text-[#080331]'
    : 'bg-[#b1dbb8] text-[#080331]';

  const heroSub =
    isClinician && viewerSurface === 'doctor' ? 'text-[#d2f2e3]' : 'text-[#0f3e17]';

  const primaryCta =
    viewerSurface === 'doctor'
      ? {
          label: `Apply under ${specialty.shortTitle}`,
          href: '/auth?mode=apply',
          secondaryLabel: 'Check Credential Requirements',
          secondaryHref: '/requirements',
        }
      : viewerSurface === 'partner'
      ? {
          label: `Register ${specialty.shortTitle}`,
          href: '/auth?flow=signup',
          secondaryLabel: 'Check Facility Accreditation',
          secondaryHref: '/requirements',
        }
      : isClinician
      ? {
          label:
            specialty.slug === 'general-practitioner'
              ? 'Consult a GP Now'
              : `Book ${specialty.shortTitle}`,
          href:
            specialty.slug === 'general-practitioner'
              ? '/auth?flow=signup&intent=instant'
              : '/auth?flow=signup&intent=schedule',
          secondaryLabel: 'View Consultation Pricing',
          secondaryHref: '/pricing',
        }
      : {
          label: 'Use Your Patient ID (PAT-XXXX)',
          href: '/auth?flow=signup',
          secondaryLabel: 'Open Partner Network Portal',
          secondaryHref: 'EXTERNAL_PARTNER',
        };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 pt-28 sm:pt-32 pb-20 space-y-14">
      {/* <div className="flex items-center gap-2 text-xs text-[#747679]">
        <Link
          href="/specialties"
          className="inline-flex items-center gap-1.5 font-semibold text-[#080331] hover:text-[#0f3e17]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Specialties</span>
        </Link>
        <span>/</span>
        <span className="text-[#0f3e17] font-medium">{specialty.title}</span>
      </div> */}

      {/* Hero */}
      <section className={`rounded-[32px] p-8 sm:p-12 lg:p-14 ${heroTone} space-y-6`}>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] px-3.5 py-1.5 rounded-full ${
              isClinician && viewerSurface === 'doctor'
                ? 'bg-white/15 text-[#e1f4df]'
                : 'bg-white text-[#0f3e17]'
            }`}
          >
            {isClinician ? (
              <Stethoscope className="w-3.5 h-3.5" />
            ) : (
              <Building2 className="w-3.5 h-3.5" />
            )}
            {specialty.badge}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-3 py-1.5 rounded-full ${
              isClinician && viewerSurface === 'doctor'
                ? 'bg-white/10 text-[#cfe7d3]'
                : 'bg-white/75 text-[#080331]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {specialty.careMode}
          </span>
        </div>

        <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] font-normal leading-[1.06] tracking-[-0.03em] max-w-4xl">
          {specialty.title}
        </h1>

        <p className={`text-base sm:text-lg leading-relaxed max-w-3xl ${heroSub}`}>
          {specialty.tagline}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <TrackedLink
            href={primaryCta.href}
            eventName="begin_onboarding"
            eventProps={{
              surface: viewerSurface,
              specialty: specialty.slug,
              placement: 'specialty_detail_hero',
            }}
            className={`px-7 py-3.5 rounded-full text-xs sm:text-sm font-semibold uppercase tracking-wider inline-flex items-center gap-2 transition ${
              viewerSurface === 'doctor'
                ? 'bg-[#4865ff] text-white'
                : viewerSurface === 'partner'
                ? 'bg-[#0a3922] text-white'
                : 'bg-[#ff643b] text-white'
            }`}
          >
            <span>{primaryCta.label}</span>
            <ArrowRight className="w-4 h-4" />
          </TrackedLink>

          {primaryCta.secondaryHref === 'EXTERNAL_PARTNER' ? (
            <TrackedLink
              portal="partner"
              subPath="/"
              currentSurface={viewerSurface}
              eventName="cross_portal_nav"
              eventProps={{ from: viewerSurface, to: 'partner', specialty: specialty.slug }}
              className="px-6 py-3.5 rounded-full text-xs sm:text-sm font-semibold border border-[#080331]/25 bg-white/80 text-[#080331] hover:bg-white inline-flex items-center gap-2"
            >
              <span>{primaryCta.secondaryLabel}</span>
            </TrackedLink>
          ) : (
            <TrackedLink
              href={primaryCta.secondaryHref}
              eventName="cta_click"
              eventProps={{ surface: viewerSurface, specialty: specialty.slug }}
              className={`px-6 py-3.5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-2 ${
                isClinician && viewerSurface === 'doctor'
                  ? 'border border-white/30 text-white hover:bg-white/10'
                  : 'border border-[#080331]/25 bg-white/80 text-[#080331] hover:bg-white'
              }`}
            >
              <span>{primaryCta.secondaryLabel}</span>
            </TrackedLink>
          )}
        </div>
      </section>

      {/* Regulatory & Pricing Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="bg-white rounded-2xl p-5 border border-[#efeeeb]">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#747679] block">
            Regulatory Governance
          </span>
          <strong className="text-sm text-[#080331] block mt-1">{specialty.regulatoryBody}</strong>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-[#efeeeb]">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#747679] block">
            Care Delivery Model
          </span>
          <strong className="text-sm text-[#080331] block mt-1">{specialty.careMode}</strong>
        </div>
        <div className="bg-[#ebf0f8] rounded-2xl p-5 border border-[#4865ff]/20">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#4865ff] block">
            Platform Pricing Structure
          </span>
          <strong className="text-sm text-[#080331] block mt-1">{specialty.pricingNote}</strong>
        </div>
      </section>

      {/* Scope & How It Operates */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-[28px] p-7 sm:p-9 border border-[#efeeeb] shadow-[0_10px_24px_rgba(75,68,57,0.06)] space-y-4">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] block">
            WHAT THIS SPECIALTY OFFERS
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal">
            Clinical scope &amp; care services
          </h2>
          <p className="text-sm text-[#747679] leading-relaxed">{specialty.summary}</p>
          <ul className="space-y-2.5 text-xs sm:text-sm text-[#080331]">
            {specialty.conditionsOrServices.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="bg-[#f8f3eb] rounded-[28px] p-7 border border-[#e3ddd2] space-y-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4865ff] block">
              {viewerSurface === 'marketing' ? 'HOW IT WORKS FOR PATIENTS' : 'PATIENT EXPERIENCE JOURNEY'}
            </span>
            <ol className="space-y-2.5 text-xs sm:text-sm text-[#222326]/90">
              {specialty.howItWorksForPatients.map((line, idx) => (
                <li key={line} className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-bold text-[#0a3922] bg-white px-2 py-0.5 rounded-full border border-[#efeeeb] shrink-0">
                    0{idx + 1}
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="bg-[#e1f4df] rounded-[28px] p-7 border border-[#b1dbb8] space-y-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17]">
              <ShieldCheck className="w-4 h-4" />
              Provider Accreditation Standards
            </span>
            <ul className="space-y-2 text-xs sm:text-sm text-[#0f3e17]">
              {specialty.requirementsForProviders.map((req) => (
                <li key={req} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      
      <section className="max-w-5xl py-16 md:py-24 mx-auto px-4 md:px-6 w-full">
        <InteractiveFAQAccordion
        eyebrow="SPECIALTY QUESTIONS"
        title={`Questions about ${specialty.title}`}
        subtitle={`Clear answers to common questions about ${specialty.title}s on Manga Healthcare.`}
        faqs={specialty.faqs}
      />
      </section>
      

      {/* Sibling Specialties */}
      <section className="hidden space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal">
            Explore other verified specialties
          </h2>
          <Link href="/specialties" className="text-xs font-semibold text-[#4865ff] hover:underline">
            View all specialties →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {siblings.map((sib) => (
            <Link
              key={sib.slug}
              href={`/specialties/${sib.slug}`}
              className="bg-white rounded-2xl p-5 border border-[#efeeeb] hover:border-[#0a3922]/35 transition flex flex-col justify-between space-y-2 group"
            >
              <div className="space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17]">
                  {sib.badge}
                </span>
                <h3 className="font-serif text-lg text-[#080331] font-normal group-hover:text-[#0f3e17]">
                  {sib.title}
                </h3>
                <p className="text-xs text-[#747679] line-clamp-2">{sib.tagline}</p>
              </div>
              <span className="text-xs font-semibold text-[#4865ff] inline-flex items-center gap-1 pt-1">
                View specialty details <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
