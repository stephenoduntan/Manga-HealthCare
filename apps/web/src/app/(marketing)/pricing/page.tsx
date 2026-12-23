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
      <div className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 pt-32 sm:pt-36 pb-24 space-y-20 sm:space-y-24">
        {/* 1. Calm Editorial Hero */}
        <section className="max-w-4xl space-y-5">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1.5 rounded-full border border-[#b1dbb8]">
            TRANSPARENT NGN PRICING
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-[58px] text-[#080331] font-normal leading-[1.04] tracking-[-0.03em]">
            Pay only when you need care. Save 50% on follow-up visits.
          </h1>
          <p className="text-base sm:text-lg text-[#5a5c63] leading-relaxed max-w-2xl">
            No monthly subscriptions during Beta. Every paid consultation includes pre-booking emergency screening, Video/Audio/Chat access, structured SOAP notes, and a signed PDF E-Prescription.
          </p>
        </section>

        {/* 2. Architectural Standard vs. Follow-Up Spread */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <div className="bg-white rounded-[28px] p-8 sm:p-10 border border-[#efeeeb] shadow-[0_12px_28px_rgba(75,68,57,0.06)] flex flex-col justify-between space-y-8">
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider bg-[#f8f3eb] text-[#080331] px-3 py-1 rounded-full">
                  Standard Consultation
                </span>
                <span className="text-xs font-medium text-[#747679]">Initial Medical or Therapy Visit</span>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="bg-[#f8f3eb] rounded-2xl p-5 border border-[#e7e1d5]">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17] block">
                    General GP
                  </span>
                  <div className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-1">
                    ₦10,000
                  </div>
                  <span className="text-[11px] text-[#747679] block mt-1">Instant Lobby or Scheduled</span>
                </div>
                <div className="bg-[#ebf0f8] rounded-2xl p-5 border border-[#4865ff]/20">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#4865ff] block">
                    Therapy / Psych
                  </span>
                  <div className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-1">
                    ₦15,000
                  </div>
                  <span className="text-[11px] text-[#5a5c63] block mt-1">45-Min Calendar Slot</span>
                </div>
              </div>

              <ul className="space-y-3 text-sm text-[#222326]/90">
                <li className="flex gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
                  <span>Mandatory 8-point safety triage (₦0 if emergency flagged)</span>
                </li>
                <li className="flex gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
                  <span>Browser Video, Audio, or 3G Chat + rash/lab photo upload</span>
                </li>
                <li className="flex gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
                  <span>Structured SOAP summary &amp; signed PDF E-Prescription</span>
                </li>
                <li className="flex gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
                  <span>MDCN, CPCN/CASSON &amp; NACP/NPA licensed clinicians</span>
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

          <div className="bg-[#e1f4df] rounded-[28px] p-8 sm:p-10 border border-[#b1dbb8] flex flex-col justify-between space-y-8">
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider bg-white text-[#0f3e17] px-3 py-1 rounded-full">
                  Discounted 14-Day Follow-Up
                </span>
                <span className="text-[11px] font-bold bg-[#0a3922] text-[#e1f4df] px-3 py-1 rounded-full">
                  Save 50%
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="bg-white rounded-2xl p-5 border border-[#b1dbb8]">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17] block">
                    GP Follow-Up
                  </span>
                  <div className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-1">
                    ₦5,000
                  </div>
                  <span className="text-[11px] text-[#747679] block mt-1">Within 14 days of visit</span>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-[#b1dbb8]">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#4865ff] block">
                    Therapy Follow-Up
                  </span>
                  <div className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-1">
                    ₦7,500
                  </div>
                  <span className="text-[11px] text-[#747679] block mt-1">Protected 45-Min Slot</span>
                </div>
              </div>

              <ul className="space-y-3 text-sm text-[#0f3e17]">
                <li className="flex gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Review lab PDFs, treatment response, or medication changes</span>
                </li>
                <li className="flex gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>One-tap follow-up prompt immediately after each session</span>
                </li>
                <li className="flex gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Full continuity with prior SOAP notes &amp; allergy vault</span>
                </li>
                <li className="flex gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Updated PDF prescription synced to your PAT-XXXX ID</span>
                </li>
              </ul>
            </div>

            <TrackedLink
              href="/auth?flow=signup&intent=schedule"
              eventName="begin_onboarding"
              eventProps={{ surface: 'marketing', plan: 'followup_comparison', placement: 'pricing_card' }}
              className="bg-[#ff643b] text-white py-4 rounded-full text-xs font-semibold uppercase tracking-wider text-center block hover:brightness-105 transition"
            >
              Book Follow-Up Review
            </TrackedLink>
          </div>
        </section>

        {/* 3. Interactive Estimator + Local Payment Rails Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7">
            <NigerianCheckoutMockup />
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between gap-6">
            <div className="bg-white rounded-[28px] p-7 sm:p-8 border border-[#efeeeb] space-y-5 flex-1">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0f3e17]">
                <ShieldCheck className="w-4 h-4" /> Protected Local Settlement
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal leading-snug">
                Paystack &amp; Flutterwave built for Nigerian banking.
              </h2>
              <p className="text-xs sm:text-sm text-[#5a5c63] leading-relaxed">
                No international card declines. Complete checkout smoothly in Naira inside one modal.{' '}
                <PortalLink portal="help" path="/patients" className="text-[#4865ff] font-semibold hover:underline">
                  Read Billing Help Guide →
                </PortalLink>
              </p>
              <div className="space-y-2.5 text-xs font-semibold text-[#080331]">
                <div className="bg-[#f8f3eb] px-4 py-3 rounded-xl flex items-center gap-2.5">
                  <CreditCard className="w-4 h-4 text-[#4865ff]" />
                  <span>Naira Debit &amp; Credit Cards</span>
                </div>
                <div className="bg-[#f8f3eb] px-4 py-3 rounded-xl flex items-center gap-2.5">
                  <Building2 className="w-4 h-4 text-[#0f3e17]" />
                  <span>Instant Direct Bank Transfer</span>
                </div>
                <div className="bg-[#f8f3eb] px-4 py-3 rounded-xl flex items-center gap-2.5">
                  <Smartphone className="w-4 h-4 text-[#ff643b]" />
                  <span>Bank USSD (*737#, *919#, *894#)</span>
                </div>
              </div>
            </div>

            <div className="bg-[#ffede8] rounded-[24px] p-6 border border-[#ff643b]/30 space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#ff643b]">
                <AlertTriangle className="w-4 h-4" /> Zero Emergency Charge
              </div>
              <h3 className="font-serif text-xl text-[#080331] font-normal">
                ₦0 charged if safety triage halts your visit
              </h3>
              <p className="text-xs text-[#222326]/85 leading-relaxed">
                Emergency screening runs before checkout opens—redirected patients never pay a fee.
              </p>
            </div>
          </div>
        </section>

        {/* 4. Transparent Refund, Grace Window & Attendance Ledger */}
        <section className="bg-white rounded-[28px] p-7 sm:p-10 border border-[#efeeeb] shadow-[0_10px_28px_rgba(75,68,57,0.05)] space-y-6">
          <div className="max-w-2xl space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4865ff] block">
              FAIRNESS &amp; REFUND POLICY
            </span>
            <h2 className="font-serif text-3xl text-[#080331] font-normal tracking-[-0.025em]">
              Clear attendance &amp; dispute rules—zero fine-print surprises.
            </h2>
          </div>

          <div className="overflow-x-auto border border-[#efeeeb] rounded-2xl">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#f8f3eb] text-[#5a5c63] text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="p-4 font-semibold">Scenario</th>
                  <th className="p-4 font-semibold">Grace Window</th>
                  <th className="p-4 font-semibold">Automated Resolution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efeeeb] text-[#222326]">
                <tr>
                  <td className="p-4 font-semibold text-[#080331]">Emergency Triage Halt</td>
                  <td className="p-4 text-[#5a5c63]">Pre-payment</td>
                  <td className="p-4 text-[#0f3e17] font-semibold">₦0 charged • 112 / 767 routing</td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#080331]">Clinician No-Attendance</td>
                  <td className="p-4 text-[#5a5c63]">+1 hour past end time</td>
                  <td className="p-4">Full 100% refund + 5% next-visit credit (if patient waited ≥10m)</td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#080331]">Patient No-Attendance</td>
                  <td className="p-4 text-[#5a5c63]">+1 hour past end time</td>
                  <td className="p-4">Eligible refund minus 5% fairness fee • +2% bonus to waiting clinician</td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#080331]">Network Drop (3G)</td>
                  <td className="p-4 text-[#5a5c63]">Within active window</td>
                  <td className="p-4">Drop cleanly to Audio or encrypted Chat with timer preserved</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="max-w-5xl mx-auto w-full">
          <InteractiveFAQAccordion title="Pricing, Refunds & Payment FAQs" faqs={PRICING_FAQS} />
        </section>
      </div>
    </MarketingPageShell>
  );
}
