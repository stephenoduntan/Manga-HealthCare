import React from 'react';
import type { Metadata } from 'next';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileUp,
  Lock,
  SearchCheck,
  ShieldCheck,
} from 'lucide-react';
import { buildMarketingMetadata, buildFaqPageJsonLd } from '@manga/portal-core/lib/seo';
import { JsonLdSchema } from '@manga/portal-core/components/marketing/JsonLdSchema';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';
import { PartnerLookupMockup } from '@manga/portal-core/components/marketing/ProductScreenMockup';
import { InteractiveFAQAccordion } from '@manga/portal-core/components/marketing/InteractiveFAQAccordion';

export const metadata: Metadata = buildMarketingMetadata({
  surface: 'partner',
  path: '/how-it-works',
  title: 'How Partner Patient ID Lookup & Order Fulfillment Works',
  description:
    'Step-by-step workflow for pharmacies, diagnostic labs, radiology centers, and referral hospitals verifying Patient ID (PAT-XXXX) orders on Manga Healthcare.',
});

const WORKFLOW_FAQS = [
  {
    question: 'What happens if a patient arrives before their consultation finishes?',
    answer:
      'Active prescriptions or lab requests only appear once the consulting physician finalizes and signs the clinical order in the consultation room.',
  },
  {
    question: 'Can diagnostic labs upload test reports directly into the portal?',
    answer:
      'Yes. Verified Diagnostic Laboratories and Radiology Centers can attach completed PDF test or imaging reports to the matching requisition, notifying both the patient and referring physician.',
  },
];

export default function PartnerHowItWorksPage() {
  return (
    <div className="pt-28 sm:pt-32 space-y-16 sm:space-y-20 pb-20">
      <JsonLdSchema data={buildFaqPageJsonLd(WORKFLOW_FAQS)} />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10">
        <div className="bg-white rounded-[32px] p-7 sm:p-12 border border-[#efeeeb] shadow-[0_12px_28px_rgba(75,68,57,0.06)] grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#4865ff]">
              PARTNER FULFILLMENT WORKFLOW
            </p>
            <h1 className="font-serif font-normal text-3xl sm:text-5xl text-[#080331] leading-[1.08]">
              From Patient ID entry to fulfilled order in under 60 seconds.
            </h1>
            <p className="text-sm sm:text-base text-[#4c4b5a] leading-relaxed">
              No paper transcription, no WhatsApp screenshot guesswork. Verified facilities enter <span className="font-mono font-semibold text-[#080331]">PAT-XXXX</span> in the Partner Portal and act immediately on orders scoped to their regulatory license.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <TrackedLink
                href="/auth?flow=signup"
                eventName="begin_onboarding"
                eventProps={{ surface: 'partner', source: 'how_it_works' }}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#0a3922] text-white text-sm font-semibold hover:bg-[#0f3e17] transition"
              >
                Register Your Facility
                <ArrowRight className="w-4 h-4" />
              </TrackedLink>
              <TrackedLink
                href="/compliance"
                eventName="cta_click"
                eventProps={{ surface: 'partner', destination: 'compliance' }}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-[#d6d1c6] text-[#080331] text-sm font-semibold hover:bg-[#f8f3eb] transition"
              >
                Read NDPR Data Scoping Rules
              </TrackedLink>
            </div>
          </div>

          <div className="lg:col-span-6">
            <PartnerLookupMockup />
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          {
            icon: SearchCheck,
            title: '1. Enter PAT-XXXX',
            body: 'Ask the walk-in patient for their Manga Patient ID or scan their printed order header inside the Partner Portal lookup screen.',
          },
          {
            icon: Lock,
            title: '2. Automatic Scope Guard',
            body: 'Backend role policies return only orders matching your facility type—keeping unrelated medical history and therapy notes private.',
          },
          {
            icon: ClipboardCheck,
            title: '3. Verify Prescriber MDCN',
            body: 'Review drug strength, duration, test panel, or referral rationale alongside the signing clinician’s verified Nigerian license ID.',
          },
          {
            icon: FileUp,
            title: '4. Dispense or Upload PDF',
            body: 'Confirm prescription dispensation at the counter or upload diagnostic lab/radiology reports so care continuity closes cleanly.',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="bg-white rounded-[24px] p-6 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.05)] space-y-3"
            >
              <div className="w-10 h-10 rounded-xl bg-[#e1f4df] text-[#0f3e17] flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="font-serif font-normal text-xl text-[#080331]">{item.title}</h2>
              <p className="text-xs sm:text-sm text-[#4c4b5a] leading-relaxed">{item.body}</p>
            </div>
          );
        })}
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-[28px] bg-[#e1f4df] p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#0f3e17]">
              <ShieldCheck className="w-4 h-4" />
              Audit-Safe Counter Workflow
            </div>
            <h2 className="font-serif font-normal text-2xl sm:text-3xl text-[#080331]">
              Every lookup creates a verifiable NDPR access record automatically.
            </h2>
            <p className="text-sm text-[#0f3e17]">
              Both your facility compliance lead and the patient can verify when an active order was accessed—eliminating dispute over unauthorized lookups.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <TrackedLink
              href="/onboarding"
              eventName="cta_click"
              eventProps={{ surface: 'partner', destination: 'onboarding' }}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#0a3922] text-white text-sm font-semibold hover:bg-[#0f3e17]"
            >
              View Accreditation Docs
              <CheckCircle2 className="w-4 h-4" />
            </TrackedLink>
          </div>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <InteractiveFAQAccordion
          eyebrow="FULFILLMENT OPERATIONS FAQ"
          title="Counter workflow questions"
          faqs={WORKFLOW_FAQS}
        />
      </section>
    </div>
  );
}
