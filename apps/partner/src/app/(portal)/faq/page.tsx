import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, HelpCircle } from 'lucide-react';
import {
  InteractiveFAQAccordion,
  type FAQItem,
} from '@manga/portal-core/components/marketing/InteractiveFAQAccordion';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata: Metadata = buildMarketingMetadata({
  surface: 'partner',
  path: '/faq',
  title: 'Partner Facility FAQs — Pharmacies, Labs, Radiology & Hospitals',
  description:
    'Frequently asked questions for Nigerian pharmacies, diagnostic labs, radiology centers, and referral hospitals joining Manga Healthcare.',
});

const PARTNER_ALL_FAQS: FAQItem[] = [
  {
    question: 'Do we need custom POS software or EMR integration to verify Patient IDs?',
    answer:
      'No. partner.mangahealthcare.com runs cleanly inside any desktop, laptop, or tablet browser. Counter staff simply log in with your verified PRT-XXXX facility account and enter the patient’s PAT-XXXX ID.',
  },
  {
    question: 'What can unverified partner accounts do before Admin approval?',
    answer:
      'You can complete and update your 4-step facility onboarding setup cleanly. However, verifying Patient IDs or fetching prescriptions and diagnostic requisitions remains disabled until Admin approves your uploaded CAC and PCN/MLSCN/RRBN/HEFAMAA credentials.',
  },
  {
    question: 'Why does facility type lock after verification?',
    answer:
      'Each partner tier carries a distinct regulatory data scope under NDPA/NDPR—Retail Pharmacies view prescriptions only, Labs and Radiology view diagnostic orders only, and only Referral Hospitals view full clinical referral summaries. Locking the verified facility type preserves strict data minimization.',
  },
  {
    question: 'Can Partner accounts ever view confidential mental health therapy notes?',
    answer:
      'No. Private psychotherapy, psychiatry, and counselling session transcripts remain shielded across all Partner Portal views, including Referral Hospitals.',
  },
  {
    question: 'How much does it cost during Beta and how do patients pay us?',
    answer:
      'Partner portal access costs ₦0 during Beta (no subscription fees or per-lookup fees). Patients settle medication, laboratory, scan, or clinic charges directly at your facility counter.',
  },
];

export default function PartnerFaqPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 pt-10 pb-20 space-y-12">
      <div className="max-w-3xl space-y-4">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1.5 rounded-full border border-[#b1dbb8]">
          <HelpCircle className="w-3.5 h-3.5" /> PARTNER PORTAL FAQS
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#080331] font-normal leading-[1.06] tracking-[-0.03em]">
          Questions answered for pharmacies, labs, imaging centers &amp; clinics.
        </h1>
        <p className="text-base text-[#222326]/80 leading-relaxed">
          Everything you need to know about accreditation vetting, PAT-XXXX counter verification, NDPR audit protection, and zero-fee Beta participation.
        </p>
      </div>

      <InteractiveFAQAccordion
        eyebrow="FREQUENTLY ASKED QUESTIONS"
        title="Operations, accreditation & privacy FAQ"
        faqs={PARTNER_ALL_FAQS}
      />

      <div className="bg-[#0a3922] text-white rounded-[28px] p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl sm:text-3xl font-normal">
            Need help with facility documents?
          </h2>
          <p className="text-xs sm:text-sm text-[#d2f2e3]">
            Contact Partner Onboarding or submit your application today.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            href="/contact"
            className="border border-white/30 text-white px-5 py-3 rounded-full text-xs font-semibold hover:bg-white/10 transition"
          >
            Contact Support
          </Link>
          <TrackedLink
            href="/auth?flow=signup"
            eventName="begin_onboarding"
            eventProps={{ surface: 'partner', placement: 'faq_cta' }}
            className="bg-[#4865ff] text-white px-6 py-3 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
          >
            <span>Get Started</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </TrackedLink>
        </div>
      </div>
    </div>
  );
}
