import React from 'react';
import type { Metadata } from 'next';
import { HelpCircle } from 'lucide-react';
import {
  InteractiveFAQAccordion,
  type FAQItem,
} from '@manga/portal-core/components/marketing/InteractiveFAQAccordion';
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
    <div className="max-w-5xl mx-auto px-4 md:px-6 pt-32 sm:pt-36 pb-20 space-y-12">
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
    </div>
  );
}
