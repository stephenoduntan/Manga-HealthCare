import React from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { MarketingPageShell } from '@manga/portal-core/components/ecosystem/EcosystemChrome';
import { PortalLink } from '@manga/portal-core/components/ecosystem/PortalLink';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';
import { NigerianCheckoutMockup } from '@manga/portal-core/components/marketing/ProductScreenMockup';
import {
  InteractiveFAQAccordion,
  type FAQItem,
} from '@manga/portal-core/components/marketing/InteractiveFAQAccordion';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata = buildMarketingMetadata({
  surface: 'marketing',
  path: '/pricing',
  title: 'Transparent NGN Consultation Pricing — Manga Healthcare',
  description:
    'Compare Standard Consultation vs. Discounted 14-Day Follow-Up fees in Naira. Supports Paystack & Flutterwave via Card, Bank Transfer, and Nigerian USSD.',
});

const PRICING_FAQS: FAQItem[] = [
  {
    question: 'Am I charged if Emergency Triage stops my booking?',
    answer:
      'No. Triage occurs strictly before payment checkout. If you select any of the 8 emergency red-flag symptoms, your flow halts at ₦0 and immediately displays 112 / 767 ambulance hotlines.',
  },
  {
    question: 'How does the 14-day follow-up discount work?',
    answer:
      'Patients booking a follow-up visit within 14 days qualify for reduced NGN follow-up pricing (₦5,000 for General Physician consultations; ₦7,500 for Psychiatry/Counselling/Psychology sessions).',
  },
  {
    question: 'What happens to my payment if a clinician or patient misses a scheduled slot?',
    answer:
      'Every scheduled slot remains open for a 1-hour grace window beyond its allotted end time. If unresolved as No Attendance, automated rules process eligible refunds (a 5% penalty applies if the patient defaults; if the clinician defaults after the patient waited >=10 minutes, the patient receives a full refund plus a 5% next-consultation discount credit).',
  },
  {
    question: 'Can I pay without a debit card?',
    answer:
      'Yes. Both Paystack and Flutterwave checkouts support Direct Bank Transfer and Nigerian Bank USSD (*737#, *919#, *894#) alongside Naira debit and credit cards.',
  },
];

export default function PatientPricingPage() {
  return (
    <MarketingPageShell activeSurface="marketing">
      <div className="max-w-6xl mx-auto px-4 md:px-6 pt-10 pb-20 space-y-16">
        <div className="max-w-3xl space-y-4">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1.5 rounded-full border border-[#b1dbb8]">
            TRANSPARENT NGN PRICING
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] text-[#080331] font-normal leading-[1.05] tracking-[-0.03em]">
            Pay only when you need care. Save 50% on follow-up visits.
          </h1>
          <p className="text-base sm:text-lg text-[#222326]/80 leading-relaxed">
            Zero monthly subscriptions during Beta. Every paid consultation includes pre-booking safety screening, encrypted Video/Audio/Chat access, structured SOAP notes, and PDF E-Prescription generation.
          </p>
        </div>

        {/* Clear Side-by-Side Comparison: Standard vs Discounted Follow-Up */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#e1f4df] rounded-[28px] p-8 sm:p-10 border border-[#b1dbb8] flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider bg-white text-[#0f3e17] px-3 py-1 rounded-full">
                  Standard Consultation
                </span>
                <span className="text-[11px] font-semibold text-[#0a3922]">
                  Initial Medical or Therapy Visit
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white rounded-2xl p-4 border border-[#b1dbb8]">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17] block">
                    General GP
                  </span>
                  <div className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-1">
                    ₦10,000
                  </div>
                  <span className="text-[11px] text-[#747679]">Instant Lobby or Scheduled</span>
                </div>
                <div className="bg-white rounded-2xl p-4 border border-[#b1dbb8]">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#4865ff] block">
                    Mental Health / Psych
                  </span>
                  <div className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-1">
                    ₦15,000
                  </div>
                  <span className="text-[11px] text-[#747679]">45-Min Calendar Slot</span>
                </div>
              </div>

              <ul className="space-y-2.5 text-xs sm:text-sm text-[#0f3e17]">
                <li className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> Mandatory 8-point safety triage (₦0 if emergency flagged)
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> Video, Audio, or 3G Chat + rash/lab photo upload
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> Structured SOAP notes &amp; signed PDF E-Prescription
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> Psychiatrists (MDCN), Counsellors (CPCN), Psychologists (NACP)
                </li>
              </ul>
            </div>

            <TrackedLink
              href="/auth?flow=signup&intent=instant"
              eventName="begin_onboarding"
              eventProps={{ surface: 'marketing', plan: 'standard_comparison', placement: 'pricing_card' }}
              className="bg-[#0a3922] text-white py-4 rounded-full text-xs font-semibold uppercase tracking-wider text-center block hover:bg-[#0f3e17] transition"
            >
              Start Standard Consultation
            </TrackedLink>
          </div>

          <div className="bg-[#ebf0f8] rounded-[28px] p-8 sm:p-10 border border-[#4865ff]/25 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider bg-white text-[#4865ff] px-3 py-1 rounded-full">
                  Discounted 14-Day Follow-Up
                </span>
                <span className="text-[11px] font-bold bg-[#0a3922] text-[#e1f4df] px-3 py-1 rounded-full">
                  Save 50%
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white rounded-2xl p-4 border border-[#4865ff]/20">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17] block">
                    GP Follow-Up
                  </span>
                  <div className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-1">
                    ₦5,000
                  </div>
                  <span className="text-[11px] text-[#747679]">Within 14 days of visit</span>
                </div>
                <div className="bg-white rounded-2xl p-4 border border-[#4865ff]/20">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#4865ff] block">
                    Therapy Follow-Up
                  </span>
                  <div className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-1">
                    ₦7,500
                  </div>
                  <span className="text-[11px] text-[#747679]">Protected 45-Min Slot</span>
                </div>
              </div>

              <ul className="space-y-2.5 text-xs sm:text-sm text-[#222326]">
                <li className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#4865ff] shrink-0 mt-0.5" /> Review lab PDFs, treatment response, or medication changes
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#4865ff] shrink-0 mt-0.5" /> One-tap follow-up prompt immediately after each session
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#4865ff] shrink-0 mt-0.5" /> Full continuity with your prior SOAP notes &amp; allergy profile
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#4865ff] shrink-0 mt-0.5" /> Updated PDF prescription synced instantly to PAT-XXXX
                </li>
              </ul>
            </div>

            <TrackedLink
              href="/auth?flow=signup&intent=schedule"
              eventName="begin_onboarding"
              eventProps={{ surface: 'marketing', plan: 'followup_comparison', placement: 'pricing_card' }}
              className="bg-[#4865ff] text-white py-4 rounded-full text-xs font-semibold uppercase tracking-wider text-center block hover:brightness-105 transition"
            >
              Book Follow-Up Review
            </TrackedLink>
          </div>
        </div>

        {/* Supported Payment Rails + Triage Halt Safety */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white rounded-[24px] p-7 sm:p-8 border border-[#efeeeb] flex flex-col justify-between gap-5">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0f3e17]">
                <ShieldCheck className="w-4 h-4" /> Protected Local Settlement
              </div>
              <h2 className="font-serif text-2xl text-[#080331] font-normal">
                Powered by Paystack &amp; Flutterwave
              </h2>
              <p className="text-xs text-[#747679]">
                Check out smoothly via Card, Transfer, or USSD without international card errors.{' '}
                <PortalLink portal="help" path="/patients" className="text-[#4865ff] underline">
                  Read Billing Help Guide
                </PortalLink>
              </p>
            </div>
            <div className="flex flex-wrap gap-3 text-xs font-semibold text-[#080331]">
              <span className="bg-[#f8f3eb] px-4 py-2.5 rounded-full border border-neutral-200 inline-flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#4865ff]" /> Debit / Credit Cards
              </span>
              <span className="bg-[#f8f3eb] px-4 py-2.5 rounded-full border border-neutral-200 inline-flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#0f3e17]" /> Bank Transfer
              </span>
              <span className="bg-[#f8f3eb] px-4 py-2.5 rounded-full border border-neutral-200 inline-flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#ff643b]" /> Nigerian USSD (*737#, *919#, *894#)
              </span>
            </div>
          </div>

          <div className="lg:col-span-4 bg-[#ffede8] rounded-[24px] p-7 border border-[#ff643b]/30 space-y-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#ff643b]">
              <AlertTriangle className="w-4 h-4" /> Zero Emergency Charge
            </div>
            <h3 className="font-serif text-xl text-[#080331] font-normal">
              ₦0 if safety triage halts your visit
            </h3>
            <p className="text-xs text-[#222326]/85 leading-relaxed">
              Because emergency red-flag screening runs before checkout, redirected patients never pay a consultation fee.
            </p>
          </div>
        </div>

        {/* Interactive Estimator */}
        <NigerianCheckoutMockup />

        <InteractiveFAQAccordion title="Pricing, Refunds & Payment FAQs" faqs={PRICING_FAQS} />
      </div>
    </MarketingPageShell>
  );
}
