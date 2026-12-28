import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  Stethoscope,
} from 'lucide-react';
import {
  ALL_SPECIALTIES,
  CLINICIAN_SPECIALTIES,
  PARTNER_SPECIALTIES,
  type SpecialtyCatalogItem,
} from '@manga/portal-core/data/marketingCatalog';
import { InteractiveFAQAccordion } from './InteractiveFAQAccordion';
import {
  SpecialtyAccreditationBar,
  SpecialtyClinicalScopeCarousel,
  SpecialtyHeroImage,
  SpecialtyPatientProcessSection,
} from './SpecialtyDetailInteractive';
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

  const primaryCta =
    viewerSurface === 'doctor'
      ? {
          label: `Apply under ${specialty.shortTitle}`,
          href: `/auth?mode=apply&specialty=${encodeURIComponent(specialty.slug)}`,
        }
      : viewerSurface === 'partner'
      ? {
          label: `Register ${specialty.shortTitle}`,
          href: '/auth?flow=signup',
        }
      : isClinician
      ? {
          label:
            specialty.slug === 'general-practitioner'
              ? 'Consult a GP Now'
              : `Book ${specialty.shortTitle}`,
          href:
            specialty.slug === 'general-practitioner'
              ? `/auth?flow=signup&intent=instant&specialty=${encodeURIComponent(specialty.slug)}`
              : `/auth?flow=signup&intent=schedule&specialty=${encodeURIComponent(specialty.slug)}`,
        }
      : {
          label: 'Use Your Patient ID (PAT-XXXX)',
          href: '/auth?flow=signup',
        };

  return (
    <div className="w-full">
      {/* 1. Hero Section with Specialty Clinician-Attending-to-Patient Image */}
      <section className="w-full pt-28 sm:pt-36 pb-12 sm:pb-16 px-4 md:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Copy & CTA */}
          <div className="lg:col-span-6 space-y-10">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] px-4 py-2 rounded-full bg-white text-[#222326]/75 border border-[#e6e3dc]">
              {isClinician ? (
                <Stethoscope className="w-3.5 h-3.5" />
              ) : (
                <Building2 className="w-3.5 h-3.5" />
              )}
              {specialty.badge}
            </span>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[54px] font-normal leading-[1.06] tracking-[-0.03em] text-[#080331]">
              {specialty.title}
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-[#5a5c63]">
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
                className={`px-7 py-3.5 rounded-full text-xs sm:text-sm font-semibold tracking-wider inline-flex items-center gap-2 transition shadow-sm ${
                  viewerSurface === 'doctor'
                    ? 'bg-[#4865ff] text-white hover:brightness-110'
                    : viewerSurface === 'partner'
                    ? 'bg-[#0a3922] text-white hover:bg-[#0f3e17]'
                    : 'bg-[#ff643b] text-white hover:brightness-110'
                }`}
              >
                <span>{primaryCta.label}</span>
                <ArrowRight className="w-4 h-4" />
              </TrackedLink>
            </div>
          </div>

          {/* Right Specialty Encounter Photograph */}
          <div className="lg:col-span-6">
            <SpecialtyHeroImage specialty={specialty} />
          </div>
        </div>
      </section>

      {/* 2. Provider Accreditation Standards (TrustAnchorBar Layout & Marquee) */}
      <SpecialtyAccreditationBar specialty={specialty} />

      {/* 3. Clinical Scope & Care Services (Braiding Palace "What changes when you join") */}
      <SpecialtyClinicalScopeCarousel specialty={specialty} />

      {/* 4 & 5. Combined Dark Green (#000a05) Section: Process + FAQs */}
      <div data-nav-theme="dark" className="w-full bg-[#000a05] text-white">
        <SpecialtyPatientProcessSection specialty={specialty} viewerSurface={viewerSurface} />

        <section className="max-w-5xl pt-12 pb-24 md:pb-28 mx-auto px-4 md:px-6 w-full border-t border-white/10">
          <InteractiveFAQAccordion
            variant="dark"
            eyebrow="SPECIALTY QUESTIONS"
            title={`Questions about ${specialty.shortTitle}`}
            subtitle={`Clear answers to common questions about ${specialty.shortTitle} care on Manga Healthcare.`}
            faqs={specialty.faqs}
          />
        </section>
      </div>

      {/* Sibling Specialties (kept hidden as before) */}
      <section className="hidden max-w-7xl mx-auto px-4 md:px-8 xl:px-0 py-16 space-y-5">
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
                  {sib.shortTitle}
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
