import React from 'react';
import {
  InteractiveFAQAccordion,
  type FAQItem,
} from '@manga/portal-core/components/marketing/InteractiveFAQAccordion';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';
import { PortalLink } from '@manga/portal-core/components/ecosystem/PortalLink';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata = buildMarketingMetadata({
  surface: 'doctor',
  path: '/faq',
  title: 'Clinician & Locum FAQ — Manga Healthcare',
  description:
    'Frequently asked questions for Nigerian doctors, psychiatrists, counsellors, clinical psychologists, and locums on credential vetting, SOAP EHR, and biweekly payouts.',
});

const CLINICIAN_ALL_FAQS: FAQItem[] = [
  {
    question: 'Can I save my onboarding setup partially and complete it later?',
    answer:
      'Yes. You can skip onboarding to inspect your dashboard and return anytime, though submission to Admin for vetting remains locked until all 5 sections (License, Degrees, Availability Schedule, Payout Account, and Consent) are completed.',
  },
  {
    question: 'Why are therapy and psychiatric consultations excluded from the Instant Lobby?',
    answer:
      'Psychiatrists (MDCN), Counsellors (CPCN/CASSON), and Clinical Psychologists (NACP/NPA) consult exclusively via scheduled calendar slots to ensure 45-minute privacy and preparation.',
  },
  {
    question: 'How do blocked dates and the Pause Consultation toggle work?',
    answer:
      'Any blocked date, duration, or period configured in Schedule & Slots removes those windows from patient booking immediately. Turning on Pause Consultation in the header temporarily hides your profile from new bookings until resumed.',
  },
  {
    question: 'What is included in the Split-Screen EHR Consultation Workspace?',
    answer:
      'You see pinned patient allergies, blood group/genotype, chronic conditions, current medications, and uploaded rash photos alongside structured SOAP inputs (Chief Complaint, HPI, Assessment, Plan), 1-click PDF E-Prescriptions, and Lab/Specialist Referrals.',
  },
  {
    question: 'When and how do clinicians receive biweekly payouts?',
    answer:
      'Completed consultations settle on a 14-day biweekly cycle into the Nigerian bank account verified via NUBAN lookup during onboarding.',
  },
  {
    question: 'What happens when consultation time is about to end?',
    answer:
      'Both clinician and patient see automated 10-minute, 5-minute, and 30-second closing countdown prompts. If allotted time expires, your SOAP/E-Prescription panel stays preserved so you can finish saving notes before clicking Conclude Call.',
  },
];

export default function DoctorFaqPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 py-12 space-y-10">
      <div className="max-w-2xl space-y-2">
        <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1 rounded-full border border-[#b1dbb8]">
          CLINICIAN HELP &amp; FAQS
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#080331] font-normal">
          Answers for Doctors, Therapists &amp; Locums.
        </h1>
      </div>

      <InteractiveFAQAccordion
        eyebrow="PRACTICE, PAYOUTS & COMPLIANCE"
        title="Everything clinicians ask before applying"
        faqs={CLINICIAN_ALL_FAQS}
      />

      <div className="bg-[#0a3922] text-white rounded-3xl p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <strong className="font-serif text-2xl font-normal block">
            Need help with a pending verification or payout?
          </strong>
          <span className="text-xs text-[#cfe7d3]">
            Contact Ops directly via our clinician support desk.
          </span>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <TrackedLink
            href="/auth?mode=apply"
            eventName="begin_onboarding"
            eventProps={{ surface: 'doctor', placement: 'faq_page' }}
            className="bg-[#4865ff] text-white px-6 py-3 rounded-full text-xs font-semibold uppercase tracking-wider"
          >
            Apply as a Clinician
          </TrackedLink>
          <PortalLink
            portal="help"
            path="/doctors"
            className="border border-white/30 text-white px-5 py-3 rounded-full text-xs font-semibold"
          >
            Open Help Centre
          </PortalLink>
        </div>
      </div>
    </div>
  );
}
