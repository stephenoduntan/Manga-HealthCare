import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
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
    <div className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 pt-32 sm:pt-36 pb-24 space-y-16 sm:space-y-20">
      <section className="max-w-4xl space-y-5">
        <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1.5 rounded-full border border-[#b1dbb8]">
          CLINICIAN OPERATIONAL WORKFLOW
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] text-[#080331] font-normal leading-[1.05] tracking-[-0.03em]">
          From MDCN verification to structured SOAP charting and payout.
        </h1>
        <p className="text-base sm:text-lg text-[#5a5c63] max-w-2xl leading-relaxed">
          Automatic session timestamping, objective attendance protections, and structured charting keep remote Nigerian practice dignified and dispute-free.
        </p>
      </section>

      {/* Timestamp & Heartbeat Guardrails Mini-UI */}
      <section className="bg-[#080331] text-white rounded-[28px] p-6 sm:p-9 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#b6ced5] inline-flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[#31ce01]" /> Automated Session Timestamp Log
          </span>
          <span className="font-mono text-[10px] bg-white/10 px-3 py-1 rounded-full text-[#e1f4df]">
            +1h grace window protected
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {[
            { label: 'Slot Entry Lock', value: 'Opens @ 14:30 WAT', note: 'Zero early interruptions' },
            { label: 'start_time Logged', value: '14:30:12 WAT', note: '30s heartbeat active' },
            { label: 'Wrap Warnings', value: '10m • 5m • 30s', note: 'Shown to both parties' },
            { label: 'end_time & Accrual', value: '14:58:40 WAT', note: 'Moves to ACCRUED ledger' },
          ].map((item) => (
            <div key={item.label} className="bg-white/10 border border-white/10 rounded-2xl p-4 space-y-1">
              <span className="text-[10px] uppercase tracking-wider text-[#b6ced5] block">{item.label}</span>
              <strong className="font-mono text-sm text-white block">{item.value}</strong>
              <span className="text-[11px] text-[#dce1f0] block">{item.note}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Workflow Steps */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {steps.map((s) => (
          <div
            key={s.num}
            className="bg-white rounded-[24px] p-6 sm:p-7 border border-[#efeeeb] flex items-start gap-5 shadow-[0_8px_20px_rgba(75,68,57,0.05)]"
          >
            <span className="font-serif text-3xl text-[#0a3922] bg-[#e1f4df] w-13 h-13 rounded-2xl flex items-center justify-center shrink-0">
              {s.num}
            </span>
            <div className="space-y-1.5">
              <h2 className="font-serif text-2xl text-[#080331] font-normal leading-snug">{s.title}</h2>
              <p className="text-xs sm:text-sm text-[#5a5c63] leading-relaxed">{s.desc}</p>
            </div>
          </div>
        ))}
      </section>

      <DoctorEhrLedgerMockup />

      <div className="flex flex-wrap gap-3">
        <TrackedLink
          href="/auth?mode=apply"
          eventName="begin_onboarding"
          eventProps={{ surface: 'doctor', placement: 'how_it_works' }}
          className="bg-[#4865ff] text-white px-7 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 hover:brightness-110 transition"
        >
          <span>Apply as a Clinician</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </TrackedLink>
        <Link
          href="/requirements"
          className="bg-[#0a3922] text-white px-7 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 hover:bg-[#0f3e17] transition"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Review Credential Requirements</span>
        </Link>
      </div>
    </div>
  );
}
