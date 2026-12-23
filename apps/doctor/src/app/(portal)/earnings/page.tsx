import React from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { DoctorEarningsEstimator } from '@manga/portal-core/components/marketing/DoctorEarningsEstimator';
import {
  InteractiveFAQAccordion,
  type FAQItem,
} from '@manga/portal-core/components/marketing/InteractiveFAQAccordion';
import { PortalLink } from '@manga/portal-core/components/ecosystem/PortalLink';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata = buildMarketingMetadata({
  surface: 'doctor',
  path: '/earnings',
  title: 'Clinician Compensation & Biweekly Payouts — Manga Healthcare',
  description:
    'Transparent platform-governed consultation fees, biweekly ACCRUED to PAID_BIWEEKLY settlement schedules, and clinician attendance bonus protections.',
});

const EARNINGS_FAQS: FAQItem[] = [
  {
    question: 'Do I have to negotiate consultation fees individually with patients?',
    answer:
      'No. Consultation fees (Standard GP ₦10,000, GP Follow-Up ₦5,000, Mental Health ₦15,000, Mental Health Follow-Up ₦7,500) and the platform commission percentage are governed transparently across the network.',
  },
  {
    question: 'What happens if video drops mid-call due to mobile data issues?',
    answer:
      'Low-bandwidth Audio and WebSocket Text Chat preserve encounter continuity, and all attendance timestamps are audited fairly against automatic start_time, heartbeat, and end_time records.',
  },
  {
    question: 'How does No-Attendance protection reward doctors who wait?',
    answer:
      'If a scheduled patient defaults past the 1-hour grace window while you attended inside the room for at least 10 minutes, you automatically earn a +2% commission bonus credit applied toward your next consultation.',
  },
];

export default function DoctorEarningsPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 pt-32 sm:pt-36 pb-24 space-y-16 sm:space-y-20">
      <section className="max-w-4xl space-y-5">
        <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4865ff] bg-[#ebf0f8] px-3.5 py-1.5 rounded-full">
          COMPENSATION &amp; BIWEEKLY PAYOUTS
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] text-[#080331] font-normal leading-[1.05] tracking-[-0.03em]">
          Transparent fee splits and 14-day NUBAN bank settlements.
        </h1>
        <p className="text-base sm:text-lg text-[#5a5c63] leading-relaxed max-w-2xl">
          Track every documented consultation from real-time accrual through biweekly payout directly inside your Clinician Ledger—no manual invoicing required.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-[28px] p-7 sm:p-8 border border-[#efeeeb] space-y-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#0f3e17]">
            Standard GP Rate
          </span>
          <div className="font-serif text-4xl text-[#080331] font-normal">
            ₦10,000
          </div>
          <p className="text-xs sm:text-sm text-[#5a5c63]">
            ₦5,000 14-day follow-up rate. Transparent clinician split accrued immediately after SOAP completion.
          </p>
        </div>

        <div className="bg-[#ebf0f8] rounded-[28px] p-7 sm:p-8 border border-[#4865ff]/20 space-y-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#4865ff]">
            Mental Health / Therapy
          </span>
          <div className="font-serif text-4xl text-[#080331] font-normal">
            ₦15,000
          </div>
          <p className="text-xs sm:text-sm text-[#222326]/85">
            ₦7,500 14-day follow-up rate on protected 45-minute scheduled slots for Psychiatrists, Counsellors &amp; Psychologists.
          </p>
        </div>

        <div className="bg-[#e1f4df] rounded-[28px] p-7 sm:p-8 border border-[#b1dbb8] space-y-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#0f3e17]">
            Payout Cadence
          </span>
          <div className="font-serif text-4xl text-[#080331] font-normal">
            14-Day Cycle
          </div>
          <p className="text-xs sm:text-sm text-[#0f3e17]">
            Ledger transitions cleanly from <span className="font-mono font-semibold">ACCRUED</span> to <span className="font-mono font-semibold">PAID_BIWEEKLY</span> into your NUBAN account.
          </p>
        </div>
      </section>

      <DoctorEarningsEstimator />

      <section className="bg-white rounded-[28px] p-7 sm:p-9 border border-[#efeeeb] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start gap-4 max-w-2xl">
          <ShieldCheck className="w-6 h-6 text-[#0f3e17] shrink-0 mt-0.5" />
          <div className="space-y-2">
            <h2 className="font-serif text-2xl text-[#080331] font-normal">
              +2% Attendance Bonus Protection for Clinicians
            </h2>
            <p className="text-xs sm:text-sm text-[#5a5c63] leading-relaxed">
              Showing up on time protects your payout: patient no-shows past the 1-hour grace window (after you wait ≥10 mins) award a +2% next-consultation bonus credit. Conversely, clinician defaults carry an 8% accountability penalty.{' '}
              <PortalLink portal="help" path="/doctors" className="text-[#4865ff] font-semibold hover:underline">
                Read Ledger Guides →
              </PortalLink>
            </p>
            <div className="flex flex-wrap gap-3 pt-1 text-xs text-[#0f3e17] font-semibold">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Objective heartbeat timestamps
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Zero manual payout chasing
              </span>
            </div>
          </div>
        </div>
        <TrackedLink
          href="/auth?mode=apply"
          eventName="begin_onboarding"
          eventProps={{ surface: 'doctor', placement: 'earnings_page' }}
          className="bg-[#0a3922] text-white px-7 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider shrink-0 self-start lg:self-auto hover:bg-[#0f3e17] transition"
        >
          Apply Now →
        </TrackedLink>
      </section>

      <section className="max-w-5xl mx-auto w-full">
        <InteractiveFAQAccordion title="Compensation & Ledger FAQs" faqs={EARNINGS_FAQS} />
      </section>
    </div>
  );
}
