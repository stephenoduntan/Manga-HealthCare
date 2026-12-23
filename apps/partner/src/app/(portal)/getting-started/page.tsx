import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';

export const metadata: Metadata = buildMarketingMetadata({
  surface: 'partner',
  path: '/getting-started',
  title: 'Getting Started as a Partner Facility — Signup to Fulfillment',
  description:
    'Step-by-step guide from facility email OTP signup and 4-step accreditation vetting to Patient ID (PAT-XXXX) counter fulfillment and direct counter payment.',
});

export default function PartnerGettingStartedPage() {
  const phases = [
    {
      num: '01',
      title: 'Facility Email + OTP Signup & Category Selection',
      desc: 'Register with your official facility email address and select 1 of the 4 verified partner tiers: Retail/Community Pharmacy, Diagnostic Laboratory, Radiology/Diagnostic Center, or Referral Hospital/Clinic.',
      tone: 'bg-white border-[#efeeeb]',
    },
    {
      num: '02',
      title: 'Complete the 4-Step Accreditation Setup',
      desc: 'Inside your dedicated setup screen, complete Facility Identity & State/LGA location, upload CAC + PCN/MLSCN/RRBN/HEFAMAA credentials, configure operating hours, and accept Partner NDPR Confidentiality.',
      tone: 'bg-[#e1f4df] border-[#b1dbb8]',
    },
    {
      num: '03',
      title: 'Admin Compliance Vetting & PRT-XXXX Activation',
      desc: 'Ops verifies your regulatory licenses before unlocking Patient ID verification—maintaining zero hardware setup and keeping your facility type locked cleanly to your license scope.',
      tone: 'bg-[#ebf0f8] border-[#4865ff]/25',
    },
    {
      num: '04',
      title: 'Verify PAT-XXXX Orders & Collect Counter Payment Directly',
      desc: 'Look up walk-in Patient IDs (PAT-XXXX) in any browser, dispense medications or upload PDF lab/radiology results, collect fees directly from patients at your counter, and maintain automatic NDPR audit_log records.',
      tone: 'bg-[#b1dbb8]/70 border-[#0f3e17]/15',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 pt-32 sm:pt-36 pb-20 space-y-14">
      <section className="bg-[#b1dbb8] text-[#080331] rounded-[32px] p-8 sm:p-12 lg:p-14 space-y-6">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0a3922] bg-white/85 px-3.5 py-1.5 rounded-full">
          <ShieldCheck className="w-3.5 h-3.5" /> HOW IT WORKS • GETTING STARTED
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl lg:text-[54px] font-normal leading-[1.06] tracking-[-0.03em] max-w-3xl">
          From facility onboarding and license vetting to counter fulfillment.
        </h1>
        <p className="text-base sm:text-lg text-[#0f3e17] max-w-2xl leading-relaxed">
          Connect your pharmacy, diagnostic lab, imaging center, or hospital to verified Nigerian teleconsultations at zero Beta software cost.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <TrackedLink
            href="/auth?flow=signup"
            eventName="begin_onboarding"
            eventProps={{ surface: 'partner', placement: 'getting_started_hero' }}
            className="bg-[#0a3922] text-white px-7 py-3.5 rounded-full text-xs sm:text-sm font-semibold uppercase tracking-wider inline-flex items-center gap-2 hover:bg-[#0f3e17] transition"
          >
            <span>Start Facility Onboarding</span>
            <ArrowRight className="w-4 h-4" />
          </TrackedLink>
          <Link
            href="/requirements"
            className="border border-[#0a3922]/30 bg-white/80 text-[#080331] px-6 py-3.5 rounded-full text-xs sm:text-sm font-semibold hover:bg-white transition"
          >
            Check Accreditation Requirements
          </Link>
        </div>
      </section>

      <section className="space-y-4">
        {phases.map((phase) => (
          <div
            key={phase.num}
            className={`rounded-[24px] p-6 sm:p-8 border ${phase.tone} flex flex-col sm:flex-row sm:items-start gap-5 shadow-[0_8px_20px_rgba(75,68,57,0.05)]`}
          >
            <span className="font-serif text-3xl text-[#0a3922] bg-white w-14 h-14 rounded-2xl border border-[#efeeeb] flex items-center justify-center shrink-0">
              {phase.num}
            </span>
            <div className="space-y-1.5">
              <h2 className="font-serif text-2xl text-[#080331] font-normal">{phase.title}</h2>
              <p className="text-xs sm:text-sm text-[#222326]/85 leading-relaxed">{phase.desc}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
        <Link
          href="/specialties"
          className="bg-white rounded-[24px] p-6 border border-[#efeeeb] hover:border-[#0a3922]/40 transition space-y-2"
        >
          <strong className="font-serif text-xl text-[#080331] font-normal block">
            Specialty You Can Offer →
          </strong>
          <p className="text-[#747679]">
            Inspect Pharmacy, Diagnostic Lab, Radiology Center, and Referral Hospital scopes.
          </p>
        </Link>
        <Link
          href="/requirements"
          className="bg-white rounded-[24px] p-6 border border-[#efeeeb] hover:border-[#0a3922]/40 transition space-y-2"
        >
          <strong className="font-serif text-xl text-[#080331] font-normal block">
            Accreditation Requirements →
          </strong>
          <p className="text-[#747679]">
            View exact CAC, PCN, MLSCN, RRBN, and HEFAMAA upload documents.
          </p>
        </Link>
        <Link
          href="/earnings"
          className="bg-[#e1f4df] rounded-[24px] p-6 border border-[#b1dbb8] hover:border-[#0f3e17] transition space-y-2"
        >
          <strong className="font-serif text-xl text-[#080331] font-normal block">
            Earnings &amp; Settlement →
          </strong>
          <p className="text-[#0f3e17]">
            Zero Beta platform fees and direct 100% patient counter collection.
          </p>
        </Link>
      </section>
    </div>
  );
}
