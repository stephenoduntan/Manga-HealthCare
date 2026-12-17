import React from 'react';
import Link from 'next/link';
import { ArrowRight, Building2, ShieldCheck, Stethoscope } from 'lucide-react';
import {
  CLINICIAN_SPECIALTIES,
  PARTNER_SPECIALTIES,
  type SpecialtyCatalogItem,
} from '@manga/portal-core/data/marketingCatalog';
import { TrackedLink } from './TrackedLink';

function SpecialtyCard({ item }: { item: SpecialtyCatalogItem }) {
  return (
    <Link
      href={`/specialties/${item.slug}`}
      className="bg-white rounded-[24px] p-6 sm:p-7 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.05)] hover:border-[#0a3922]/35 transition flex flex-col justify-between space-y-4 group"
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider bg-[#e1f4df] text-[#0f3e17] px-3 py-1 rounded-full">
            {item.badge}
          </span>
          <span className="text-[10px] font-medium text-[#747679]">{item.careMode}</span>
        </div>
        <h3 className="font-serif text-2xl text-[#080331] font-normal group-hover:text-[#0f3e17] transition">
          {item.title}
        </h3>
        <p className="text-xs sm:text-sm text-[#747679] leading-relaxed">{item.tagline}</p>
      </div>
      <div className="pt-2 border-t border-[#efeeeb] flex items-center justify-between text-xs">
        <span className="font-medium text-[#080331]">{item.pricingNote}</span>
        <span className="font-semibold text-[#4865ff] inline-flex items-center gap-1 shrink-0">
          Details <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </Link>
  );
}

export function SpecialtiesDirectoryView({
  viewerSurface,
}: {
  viewerSurface: 'marketing' | 'doctor' | 'partner';
}) {
  const showClinicians = viewerSurface === 'marketing' || viewerSurface === 'doctor';
  const showPartners = viewerSurface === 'marketing' || viewerSurface === 'partner';

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 pt-10 pb-20 space-y-14">
      <div className="max-w-3xl space-y-4">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1.5 rounded-full border border-[#b1dbb8]">
          <ShieldCheck className="w-3.5 h-3.5" />
          {viewerSurface === 'doctor'
            ? 'ELIGIBLE CLINICIAN TRACKS'
            : viewerSurface === 'partner'
            ? 'ACCREDITED PARTNER FACILITY CATEGORIES'
            : 'VERIFIED SPECIALTIES ACROSS MANGA HEALTHCARE'}
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] text-[#080331] font-normal leading-[1.05] tracking-[-0.03em]">
          {viewerSurface === 'doctor'
            ? 'Clinical specialties you can offer on Manga Healthcare.'
            : viewerSurface === 'partner'
            ? 'Partner facility categories connected to Patient IDs.'
            : 'Licensed Nigerian doctors, mental health specialists, and partner facilities.'}
        </h1>
        <p className="text-base sm:text-lg text-[#222326]/80 leading-relaxed">
          {viewerSurface === 'doctor'
            ? 'Select your regulatory profession during onboarding—our platform sets license requirements, booking slot structure, and SOAP scoping automatically.'
            : viewerSurface === 'partner'
            ? 'Each facility type unlocks a strictly scoped counter view of Patient ID (PAT-XXXX) records aligned with PCN, MLSCN, or State MoH / HEFAMAA rules.'
            : 'Inspect what each clinical practitioner track and fulfillment partner provides—every specialty below operates actively inside the Manga ecosystem.'}
        </p>
      </div>

      {showClinicians && (
        <section className="space-y-6">
          <div className="flex items-center gap-2.5">
            <Stethoscope className="w-5 h-5 text-[#0a3922]" />
            <h2 className="font-serif text-3xl text-[#080331] font-normal">
              Clinician Specialties (Doctor Portal)
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {CLINICIAN_SPECIALTIES.map((item) => (
              <SpecialtyCard key={item.slug} item={item} />
            ))}
          </div>
        </section>
      )}

      {showPartners && (
        <section className="space-y-6">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-[#0f3e17]" />
            <h2 className="font-serif text-3xl text-[#080331] font-normal">
              Fulfillment Specialties (Partner Portal)
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {PARTNER_SPECIALTIES.map((item) => (
              <SpecialtyCard key={item.slug} item={item} />
            ))}
          </div>
        </section>
      )}

      <div className="bg-[#0a3922] text-white rounded-[32px] p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-xl">
          <h2 className="font-serif text-2xl sm:text-3xl font-normal">
            {viewerSurface === 'doctor'
              ? 'Ready to verify your license and start consulting?'
              : viewerSurface === 'partner'
              ? 'Ready to accredit your pharmacy, lab, or hospital?'
              : 'Need medical care or specialist guidance today?'}
          </h2>
          <p className="text-xs sm:text-sm text-[#d2f2e3]">
            {viewerSurface === 'marketing'
              ? 'Sign up in seconds with OTP, pass the 8-point safety check, and connect directly in your browser.'
              : 'Submit credentials progressively inside the guided onboarding portal for Admin verification.'}
          </p>
        </div>
        <TrackedLink
          href={
            viewerSurface === 'doctor'
              ? '/auth?mode=apply'
              : viewerSurface === 'partner'
              ? '/auth?flow=signup'
              : '/auth?flow=signup&intent=instant'
          }
          eventName="begin_onboarding"
          eventProps={{ surface: viewerSurface, placement: 'specialties_directory_cta' }}
          className="bg-[#ff643b] text-white px-7 py-3.5 rounded-full text-xs sm:text-sm font-semibold uppercase tracking-wider inline-flex items-center gap-2 shrink-0 hover:brightness-110 transition"
        >
          <span>Get Started</span>
          <ArrowRight className="w-4 h-4" />
        </TrackedLink>
      </div>
    </div>
  );
}
