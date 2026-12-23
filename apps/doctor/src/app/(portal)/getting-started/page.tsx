import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, ShieldCheck, Wallet } from 'lucide-react';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';

export const metadata: Metadata = buildMarketingMetadata({
  surface: 'doctor',
  path: '/getting-started',
  title: 'Getting Started as a Clinician — Signup, Onboarding to Getting Paid',
  description:
    'Complete guide from clinician OTP signup and 5-step MDCN/CPCN/NACP onboarding to conducting SOAP consultations and receiving automated biweekly payouts.',
});

export default function DoctorGettingStartedPage() {
  const phases = [
    {
      num: '01',
      title: 'Email + OTP Registration & Profession Selection',
      desc: 'Verify your official email via 6-digit OTP and select your profession track: General Practitioner (MDCN), Psychiatrist (MDCN), Counsellor (CPCN/CASSON), or Clinical Psychologist (NACP/NPA).',
      tone: 'bg-white border-[#efeeeb]',
    },
    {
      num: '02',
      title: 'Complete the 5-Section Guided Onboarding Setup',
      desc: 'On the dedicated onboarding workspace, upload your license number & certificate, medical degrees & spoken languages, weekly Start/End hours + slot duration, Nigerian NUBAN bank payout account, and Clinician NDPR Consent. You can save drafts and finish later before submitting to Admin.',
      tone: 'bg-[#e1f4df] border-[#b1dbb8]',
    },
    {
      num: '03',
      title: 'Admin Compliance Vetting & Activation',
      desc: 'Ops reviews your uploaded practicing credentials. Once approved (or once issued a LOC-XXXX Locum credential), your profile unlocks patient bookings and Instant Lobby claims.',
      tone: 'bg-[#ebf0f8] border-[#4865ff]/25',
    },
    {
      num: '04',
      title: 'Consult Triage-Cleared Patients & Document SOAP Notes',
      desc: 'Receive 45m & 5m appointment reminders, inspect pre-loaded allergy/bio-data alerts, consult over Video/Audio/Chat, chart Chief Complaint/Hx/Assessment/Plan, and issue 1-click PDF prescriptions or lab orders.',
      tone: 'bg-white border-[#efeeeb]',
    },
    {
      num: '05',
      title: 'Accrue Earnings Automatically & Get Paid Biweekly',
      desc: 'Completed, documented consultations move straight into ACCRUED ledger status using platform-governed rates and settle every 14 days (PAID_BIWEEKLY) to your NUBAN-verified Nigerian bank account.',
      tone: 'bg-[#b1dbb8]/70 border-[#0f3e17]/15',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 pt-32 sm:pt-36 pb-20 space-y-14">
      <section className="bg-[#0a3922] text-white rounded-[32px] p-8 sm:p-12 lg:p-14 space-y-6">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#e1f4df] bg-white/15 px-3.5 py-1.5 rounded-full">
          <ShieldCheck className="w-3.5 h-3.5" /> HOW IT WORKS • GETTING STARTED
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl lg:text-[54px] font-normal leading-[1.06] tracking-[-0.03em] max-w-3xl">
          From clinician signup and credential vetting to biweekly payouts.
        </h1>
        <p className="text-base sm:text-lg text-[#d2f2e3] max-w-2xl leading-relaxed">
          Everything you need to start consulting Nigerian patients legally, safely, and sustainably on doctor.mangahealthcare.com.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <TrackedLink
            href="/auth?mode=apply"
            eventName="begin_onboarding"
            eventProps={{ surface: 'doctor', placement: 'getting_started_hero' }}
            className="bg-[#4865ff] text-white px-7 py-3.5 rounded-full text-xs sm:text-sm font-semibold uppercase tracking-wider inline-flex items-center gap-2 hover:brightness-110 transition"
          >
            <span>Start Clinician Application</span>
            <ArrowRight className="w-4 h-4" />
          </TrackedLink>
          <Link
            href="/requirements"
            className="border border-white/30 text-white px-6 py-3.5 rounded-full text-xs sm:text-sm font-semibold hover:bg-white/10 transition"
          >
            Review Credential Requirements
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
            Inspect GP, Psychiatrist, Counsellor, and Clinical Psychologist scopes and slot rules.
          </p>
        </Link>
        <Link
          href="/requirements"
          className="bg-white rounded-[24px] p-6 border border-[#efeeeb] hover:border-[#0a3922]/40 transition space-y-2"
        >
          <strong className="font-serif text-xl text-[#080331] font-normal block">
            License Requirements →
          </strong>
          <p className="text-[#747679]">
            Verify accepted MDCN, CPCN/CASSON, NACP/NPA, and LOC-XXXX documents.
          </p>
        </Link>
        <Link
          href="/earnings"
          className="bg-[#ebf0f8] rounded-[24px] p-6 border border-[#4865ff]/25 hover:border-[#4865ff] transition space-y-2"
        >
          <div className="inline-flex items-center gap-1.5 font-serif text-xl text-[#080331] font-normal">
            <Wallet className="w-5 h-5 text-[#4865ff]" />
            <span>Earnings &amp; Payment →</span>
          </div>
          <p className="text-[#222326]/80">
            Use our biweekly payout calculator and inspect +2% attendance bonus protections.
          </p>
        </Link>
      </section>
    </div>
  );
}
