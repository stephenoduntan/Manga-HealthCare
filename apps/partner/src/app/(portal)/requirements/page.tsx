import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, FileCheck2, Lock } from 'lucide-react';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';
import { PARTNER_SPECIALTIES } from '@manga/portal-core/data/marketingCatalog';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';

export const metadata: Metadata = buildMarketingMetadata({
  surface: 'partner',
  path: '/requirements',
  title: 'Partner Facility Credential & Accreditation Requirements — Manga Healthcare',
  description:
    'Required Nigerian regulatory documents for Retail Pharmacies (PCN), Diagnostic Labs (MLSCN), Radiology Centers (RRBN), and Referral Hospitals (HEFAMAA/MoH).',
});

export default function PartnerRequirementsPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 pt-32 sm:pt-36 pb-20 space-y-12">
      <div className="max-w-3xl space-y-4">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1.5 rounded-full border border-[#b1dbb8]">
          <FileCheck2 className="w-3.5 h-3.5" /> PARTNER CREDENTIAL CHECKLIST
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#080331] font-normal leading-[1.06] tracking-[-0.03em]">
          Accreditation requirements across all four facility tiers.
        </h1>
        <p className="text-base text-[#222326]/80 leading-relaxed">
          Patient ID (PAT-XXXX) lookup remains locked until Admin Compliance verifies active CAC and regulatory documentation matching your selected facility category.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {PARTNER_SPECIALTIES.map((spec) => (
          <div
            key={spec.slug}
            className="bg-white rounded-[24px] p-7 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.05)] flex flex-col justify-between space-y-5"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-[#e1f4df] text-[#0f3e17] px-3 py-1 rounded-full">
                  {spec.badge}
                </span>
                <span className="text-[11px] font-medium text-[#747679]">{spec.regulatoryBody}</span>
              </div>
              <h2 className="font-serif text-2xl text-[#080331] font-normal">{spec.title}</h2>
              <ul className="space-y-2 text-xs sm:text-sm text-[#222326]/85">
                {spec.requirementsForProviders.map((req) => (
                  <li key={req} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link
              href={`/specialties/${spec.slug}`}
              className="text-xs font-semibold text-[#4865ff] hover:underline inline-flex items-center gap-1"
            >
              Inspect {spec.shortTitle} scope &amp; data permissions <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ))}
      </div>

      <div className="bg-[#0a3922] text-white rounded-[28px] p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#b1dbb8]">
            <Lock className="w-4 h-4" /> Locked Facility Type After Verification
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-normal">
            Your facility type locks upon approval to uphold NDPR scoping.
          </h2>
          <p className="text-xs sm:text-sm text-[#cfe7d3]">
            Facility category can be updated while Pending or Rejected; once verified, permissions strictly match your approved license scope.
          </p>
        </div>
        <TrackedLink
          href="/auth?flow=signup"
          eventName="begin_onboarding"
          eventProps={{ surface: 'partner', placement: 'requirements_cta' }}
          className="bg-[#4865ff] text-white px-7 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 shrink-0"
        >
          <span>Submit Credentials</span>
          <ArrowRight className="w-4 h-4" />
        </TrackedLink>
      </div>
    </div>
  );
}
