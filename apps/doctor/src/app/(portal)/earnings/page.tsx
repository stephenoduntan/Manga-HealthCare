import React from 'react';
import { ShieldCheck } from 'lucide-react';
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
    <div className="max-w-5xl mx-auto px-4 md:px-6 py-12 space-y-12">
      <div className="max-w-3xl space-y-3">
        <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4865ff] bg-[#ebf0f8] px-3.5 py-1 rounded-full">
          COMPENSATION &amp; BIWEEKLY PAYOUTS
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#080331] font-normal leading-tight">
          Transparent fee splits and 14-day NUBAN bank settlements.
        </h1>
        <p className="text-sm sm:text-base text-[#747679] leading-relaxed">
          Track every documented consultation from real-time accrual through biweekly payout directly inside your Clinician Ledger.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-3xl p-7 border border-[#efeeeb] space-y-2">
          <span className="text-xs font-semibold uppercase text-[#0f3e17]">
            Standard GP Rate
          </span>
          <div className="font-serif text-3xl text-[#080331] font-normal">
            ₦10,000 Gross
          </div>
          <p className="text-xs text-[#747679]">
            ₦5,000 14-day follow-up rate. Transparent clinician split accrued immediately after SOAP completion.
          </p>
        </div>

        <div className="bg-[#ebf0f8] rounded-3xl p-7 border border-[#4865ff]/20 space-y-2">
          <span className="text-xs font-semibold uppercase text-[#4865ff]">
            Mental Health / Therapy
          </span>
          <div className="font-serif text-3xl text-[#080331] font-normal">
            ₦15,000 Gross
          </div>
          <p className="text-xs text-[#222326]">
            ₦7,500 14-day follow-up rate on protected 45-minute scheduled slots for Psychiatrists, Counsellors &amp; Psychologists.
          </p>
        </div>

        <div className="bg-[#e1f4df] rounded-3xl p-7 border border-[#b1dbb8] space-y-2">
          <span className="text-xs font-semibold uppercase text-[#0f3e17]">
            Payout Cadence
          </span>
          <div className="font-serif text-3xl text-[#080331] font-normal">
            14-Day Biweekly
          </div>
          <p className="text-xs text-[#0f3e17]">
            Ledger transitions cleanly from <span className="font-mono">ACCRUED</span> to <span className="font-mono">PAID_BIWEEKLY</span> into your NUBAN account.
          </p>
        </div>
      </div>

      <DoctorEarningsEstimator />

      <div className="bg-white rounded-3xl p-7 border border-[#efeeeb] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#0f3e17] shrink-0 mt-0.5" />
          <div className="text-xs text-[#5a5c63] leading-relaxed">
            <strong className="text-[#080331] block">
              +2% Attendance Bonus Protection for Clinicians
            </strong>
            Showing up on time protects your payout: patient no-shows after you wait 10+ minutes award a +2% next-consultation bonus credit.{' '}
            <PortalLink portal="help" path="/doctors" className="text-[#4865ff] underline">
              Read Ledger Guides
            </PortalLink>
          </div>
        </div>
        <TrackedLink
          href="/auth?mode=apply"
          eventName="begin_onboarding"
          eventProps={{ surface: 'doctor', placement: 'earnings_page' }}
          className="bg-[#0a3922] text-white px-6 py-3 rounded-full text-xs font-semibold uppercase tracking-wider shrink-0"
        >
          Apply Now →
        </TrackedLink>
      </div>

      <InteractiveFAQAccordion title="Compensation & Ledger FAQs" faqs={EARNINGS_FAQS} />
    </div>
  );
}
