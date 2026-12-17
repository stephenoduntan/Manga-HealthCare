import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Building2, CheckCircle2, Wallet } from 'lucide-react';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';

export const metadata: Metadata = buildMarketingMetadata({
  surface: 'partner',
  path: '/earnings',
  title: 'Partner Settlement & Revenue Model — Zero Beta Software Fees',
  description:
    'How pharmacies, diagnostic laboratories, radiology centers, and referral hospitals collect direct patient counter payments on Manga Healthcare at zero Beta software cost.',
});

export default function PartnerEarningsPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 pt-10 pb-20 space-y-12">
      <div className="max-w-3xl space-y-4">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4865ff] bg-[#ebf0f8] px-3.5 py-1.5 rounded-full">
          <Wallet className="w-3.5 h-3.5" /> PARTNER SETTLEMENT &amp; FEES
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#080331] font-normal leading-[1.06] tracking-[-0.03em]">
          100% direct counter settlement. Zero Beta platform charges.
        </h1>
        <p className="text-base text-[#222326]/80 leading-relaxed">
          Manga Healthcare sends clear, verifiable digital prescriptions, diagnostic requests, and hospital referrals straight to your counter without taxing your dispensary or laboratory revenue.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#e1f4df] rounded-[28px] p-8 border border-[#b1dbb8] space-y-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider bg-white text-[#0f3e17] px-3 py-1 rounded-full">
            Beta Partner Software Cost
          </span>
          <div className="font-serif text-4xl sm:text-5xl text-[#080331] font-normal">₦0 / mo</div>
          <ul className="space-y-2.5 text-xs sm:text-sm text-[#0f3e17]">
            <li className="flex gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> Zero onboarding or credential vetting charge
            </li>
            <li className="flex gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> Unlimited Patient ID (PAT-XXXX) lookups per month
            </li>
            <li className="flex gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> Unlimited PDF diagnostic &amp; radiology result uploads
            </li>
          </ul>
        </div>

        <div className="bg-white rounded-[28px] p-8 border border-[#efeeeb] shadow-[0_10px_24px_rgba(75,68,57,0.06)] space-y-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider bg-[#f8f3eb] text-[#080331] px-3 py-1 rounded-full">
            Counter Settlement Flow
          </span>
          <div className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal">
            Direct Patient Payment
          </div>
          <ul className="space-y-2.5 text-xs sm:text-sm text-[#222326]/85">
            <li className="flex gap-2">
              <Building2 className="w-4 h-4 text-[#4865ff] shrink-0 mt-0.5" /> Patients pay your pharmacy, lab, scan center, or clinic directly via cash, POS card, or transfer
            </li>
            <li className="flex gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" /> Standardize retail &amp; test pricing at your facility counter—zero margin compression
            </li>
            <li className="flex gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" /> Fewer walked-away prescriptions caused by unreadable handwritten notes
            </li>
          </ul>
        </div>
      </div>

      <div className="bg-[#0a3922] text-white rounded-[28px] p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl sm:text-3xl font-normal">
            Join the partner fulfillment network today
          </h2>
          <p className="text-xs sm:text-sm text-[#d2f2e3]">
            Complete onboarding in 4 clear steps or review accreditation standards first.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            href="/requirements"
            className="border border-white/30 text-white px-5 py-3 rounded-full text-xs font-semibold hover:bg-white/10 transition"
          >
            Check Requirements
          </Link>
          <TrackedLink
            href="/auth?flow=signup"
            eventName="begin_onboarding"
            eventProps={{ surface: 'partner', placement: 'earnings_cta' }}
            className="bg-[#4865ff] text-white px-6 py-3 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
          >
            <span>Partner With Us</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </TrackedLink>
        </div>
      </div>
    </div>
  );
}
