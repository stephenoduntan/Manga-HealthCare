import React from 'react';
import { Building2, CheckCircle2, CreditCard, ShieldCheck, Smartphone } from 'lucide-react';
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
    'Pay-per-consultation telehealth fees in Naira with reduced 14-day follow-up pricing. Supports Paystack & Flutterwave via Card, Bank Transfer, and Nigerian USSD.',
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
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-12 space-y-12">
        <div className="max-w-3xl space-y-3">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1 rounded-full border border-[#b1dbb8]">
            TRANSPARENT NGN PRICING
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#080331] font-normal leading-tight">
            Pay only when you need care. Reduced rates for follow-ups.
          </h1>
          <p className="text-sm sm:text-base text-[#747679] leading-relaxed">
            Zero monthly subscriptions during Beta. Every consultation includes pre-booking safety triage, encrypted Video/Audio/Chat access, structured SOAP charting, and PDF E-Prescription generation.
          </p>
        </div>

        {/* 3 Transparent Consultation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#e1f4df] rounded-[28px] p-8 border border-[#b1dbb8] flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider bg-white text-[#0f3e17] px-3 py-1 rounded-full">
                Standard GP Consultation
              </span>
              <div className="font-serif text-4xl text-[#080331] font-normal">₦10,000</div>
              <ul className="space-y-2 text-xs sm:text-sm text-[#0f3e17]">
                <li className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> Mandatory 8-point safety triage
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> Instant Lobby or Scheduled Slot
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> Video, Audio, or 3G Chat + rash upload
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> SOAP summary &amp; PDF E-Prescription
                </li>
              </ul>
            </div>
            <TrackedLink
              href="/auth?intent=instant"
              eventName="begin_onboarding"
              eventProps={{ surface: 'marketing', plan: 'gp_standard', placement: 'pricing_card' }}
              className="bg-[#0a3922] text-white py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider text-center block hover:bg-[#0f3e17] transition"
            >
              Start GP Consultation
            </TrackedLink>
          </div>

          <div className="bg-[#ebf0f8] rounded-[28px] p-8 border border-[#4865ff]/25 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider bg-white text-[#4865ff] px-3 py-1 rounded-full">
                14-Day Follow-Up Consultation
              </span>
              <div>
                <div className="font-serif text-4xl text-[#080331] font-normal">₦5,000</div>
                <span className="text-[11px] text-[#4865ff] font-semibold">
                  GP Follow-Up • Mental Health Follow-Up: ₦7,500
                </span>
              </div>
              <ul className="space-y-2 text-xs sm:text-sm text-[#222326]">
                <li className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#4865ff] shrink-0 mt-0.5" /> 50% continuity discount rate
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#4865ff] shrink-0 mt-0.5" /> Full review of prior notes &amp; lab results
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#4865ff] shrink-0 mt-0.5" /> Updated PDF prescription if indicated
                </li>
              </ul>
            </div>
            <TrackedLink
              href="/auth?intent=schedule"
              eventName="begin_onboarding"
              eventProps={{ surface: 'marketing', plan: 'followup', placement: 'pricing_card' }}
              className="bg-[#4865ff] text-white py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider text-center block hover:brightness-105 transition"
            >
              Book Follow-Up Review
            </TrackedLink>
          </div>

          <div className="bg-[#b1dbb8] rounded-[28px] p-8 border border-[#0f3e17]/20 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider bg-white text-[#0a3922] px-3 py-1 rounded-full">
                Mental Health &amp; Therapy Slot
              </span>
              <div className="font-serif text-4xl text-[#080331] font-normal">₦15,000</div>
              <ul className="space-y-2 text-xs sm:text-sm text-[#0f3e17]">
                <li className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> Protected 45-min calendar slot
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> Psychiatrist (MDCN), Counsellor (CPCN), or Clinical Psychologist (NACP)
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> Private notes strictly shielded under NDPR
                </li>
              </ul>
            </div>
            <TrackedLink
              href="/auth?intent=schedule"
              eventName="begin_onboarding"
              eventProps={{ surface: 'marketing', plan: 'therapy', placement: 'pricing_card' }}
              className="bg-white text-[#080331] py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider text-center block hover:bg-[#f8f3eb] transition"
            >
              Reserve Calendar Slot
            </TrackedLink>
          </div>
        </div>

        {/* Interactive Estimator + Supported Nigerian Channels */}
        <NigerianCheckoutMockup />

        <div className="bg-white rounded-3xl p-7 sm:p-8 border border-[#efeeeb] flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0f3e17]">
              <ShieldCheck className="w-4 h-4" /> Protected Checkout
            </div>
            <strong className="font-serif text-2xl text-[#080331] font-normal block">
              Powered by Paystack &amp; Flutterwave
            </strong>
            <span className="text-xs text-[#747679]">
              Halted emergency triage bookings incur zero charges.{' '}
              <PortalLink portal="help" path="/patients" className="text-[#4865ff] underline">
                Read Billing Help Guide
              </PortalLink>
            </span>
          </div>
          <div className="flex flex-wrap gap-3 text-xs font-semibold text-[#080331]">
            <span className="bg-[#f8f3eb] px-4 py-2.5 rounded-full border border-neutral-200 inline-flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#4865ff]" /> Debit / Credit Cards
            </span>
            <span className="bg-[#f8f3eb] px-4 py-2.5 rounded-full border border-neutral-200 inline-flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#0f3e17]" /> Bank Transfer
            </span>
            <span className="bg-[#f8f3eb] px-4 py-2.5 rounded-full border border-neutral-200 inline-flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#ff643b]" /> Nigerian USSD
            </span>
          </div>
        </div>

        <InteractiveFAQAccordion title="Pricing, Refunds & Payment FAQs" faqs={PRICING_FAQS} />
      </div>
    </MarketingPageShell>
  );
}
