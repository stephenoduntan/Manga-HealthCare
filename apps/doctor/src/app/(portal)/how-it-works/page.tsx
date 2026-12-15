import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { DoctorEhrLedgerMockup } from '@manga/portal-core/components/marketing/ProductScreenMockup';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata = buildMarketingMetadata({
  surface: 'doctor',
  path: '/how-it-works',
  title: 'Clinician Workflow — Consultation Room, SOAP EHR & Biweekly Ledger',
  description:
    'Step-by-step operational guide for Nigerian clinicians on Manga Healthcare: MDCN vetting, weekly slot configuration, live lobby claims, SOAP charting, PDF E-Rx, and payouts.',
});

export default function DoctorHowItWorksPage() {
  const steps = [
    {
      num: '01',
      title: 'Credential Vetting & Account Activation',
      desc: 'Complete the 5-step clinician onboarding setup (Profession & License, Degrees, Schedule, Bank NUBAN & Consent). Admin/Ops reviews your certificate before enabling patient care.',
    },
    {
      num: '02',
      title: 'Weekly Availability & Block-Date Control',
      desc: 'Publish recurring Start/End availability and 25–30m or 40–45m slot durations synced directly to your Schedule calendar. Block specific days/periods or toggle Pause Consultation anytime.',
    },
    {
      num: '03',
      title: '45m/5m Appointment Alerts & Live Lobby Claims',
      desc: 'Receive automated email & push reminders 45 minutes and 5 minutes before booked appointments, or claim triage-cleared patients directly from the Instant Lobby queue.',
    },
    {
      num: '04',
      title: 'Multi-Modal Room & Automatic Time-Tracking',
      desc: 'Review pinned allergy alerts & patient bio-data immediately. Rooms log start_time, 30s attendance heartbeats, end_time, and display 10m, 5m, and 30s session closing warnings.',
    },
    {
      num: '05',
      title: 'Structured SOAP Charting, PDF E-Rx & Referrals',
      desc: 'Document Chief Complaint, Body of Hx, Assessment, and Plan alongside 1-click MDCN-stamped PDF E-Prescriptions and Lab/Imaging/Hospital referral orders tied to PAT-XXXX.',
    },
    {
      num: '06',
      title: 'Real-Time Ledger & Biweekly Payout Cycle',
      desc: 'Accrued consultation splits update immediately upon encounter completion and settle biweekly to your NUBAN-verified bank account.',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 py-12 space-y-10">
      <div className="max-w-3xl space-y-2">
        <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1 rounded-full border border-[#b1dbb8]">
          CLINICIAN OPERATIONAL WORKFLOW
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#080331] font-normal">
          From MDCN verification to structured SOAP charting and payout.
        </h1>
      </div>

      <div className="space-y-4">
        {steps.map((s) => (
          <div
            key={s.num}
            className="bg-white rounded-3xl p-6 sm:p-7 border border-[#efeeeb] flex items-start gap-5 shadow-xs"
          >
            <span className="font-serif text-3xl text-[#0a3922] bg-[#e1f4df] w-14 h-14 rounded-2xl flex items-center justify-center shrink-0">
              {s.num}
            </span>
            <div className="space-y-1">
              <h2 className="font-serif text-2xl text-[#080331] font-normal">{s.title}</h2>
              <p className="text-xs sm:text-sm text-[#747679] leading-relaxed">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <DoctorEhrLedgerMockup />

      <div className="flex flex-wrap gap-3">
        <TrackedLink
          href="/auth?mode=apply"
          eventName="begin_onboarding"
          eventProps={{ surface: 'doctor', placement: 'how_it_works' }}
          className="bg-[#4865ff] text-white px-7 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2"
        >
          <span>Apply as a Clinician</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </TrackedLink>
        <Link
          href="/requirements"
          className="bg-[#0f3e17] text-white px-7 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider inline-block"
        >
          Review Credential Requirements →
        </Link>
      </div>
    </div>
  );
}
