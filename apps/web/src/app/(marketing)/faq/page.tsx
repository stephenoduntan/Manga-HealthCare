import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, HelpCircle, PhoneCall } from 'lucide-react';
import { MarketingPageShell } from '@manga/portal-core/components/ecosystem/EcosystemChrome';
import {
  InteractiveFAQAccordion,
  type FAQItem,
} from '@manga/portal-core/components/marketing/InteractiveFAQAccordion';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata: Metadata = buildMarketingMetadata({
  surface: 'marketing',
  path: '/faq',
  title: 'Patient Frequently Asked Questions — Manga Healthcare',
  description:
    'Answers on browser access, 8-symptom emergency triage, Paystack & USSD checkout, 14-day follow-up discounts, PAT-XXXX pharmacy pickup, and NDPA privacy.',
});

const PATIENT_ALL_FAQS: FAQItem[] = [
  {
    question: 'Do I need to install an app before consulting a doctor?',
    answer:
      'No. Manga Healthcare runs cleanly inside Chrome, Safari, Edge, and mobile browsers on any phone or computer—sign up via phone or email + 6-digit OTP and enter care immediately.',
  },
  {
    question: 'How does the mandatory 8-symptom emergency triage gate protect me?',
    answer:
      'Before payment or lobby queueing, you screen against 8 red-flag symptoms (chest pressure, difficulty breathing, stroke signs, severe bleeding, unconsciousness/seizure, severe allergic reaction, self-harm crisis, and severe pregnancy pain/bleeding). Triggering any red flag halts booking at ₦0 and displays one-tap 112 / 767 ambulance dialers.',
  },
  {
    question: 'What is the difference between "Talk to Doctor Now" and Scheduled Calendar Slots?',
    answer:
      '"Talk to Doctor Now" places you into a live GP queue for acute issues like fever, malaria symptoms, or skin rashes. Scheduled Calendar Slots let you search verified practitioners by specialty and pick an exact date and time—which is mandatory for Psychiatrists, Counsellors, and Clinical Psychologists.',
  },
  {
    question: 'What happens if my internet connection drops to 3G during a call?',
    answer:
      'Rooms allow seamless transition between Video, Audio-only, and lightweight Text Chat without losing your session timer or clinician. You can also upload rash or lab-slip photos straight into the room.',
  },
  {
    question: 'What payment methods work and how do 14-day follow-up discounts apply?',
    answer:
      'Checkout supports Paystack and Flutterwave via Naira Debit/Credit Cards, Direct Bank Transfers, and USSD (*737#, *919#, *894#). Standard GP consultations are ₦10,000 (₦5,000 for 14-day follow-ups) and Mental Health visits are ₦15,000 (₦7,500 for follow-ups)—with zero monthly subscriptions.',
  },
  {
    question: 'How do accredited pharmacies and labs fulfill my orders using PAT-XXXX?',
    answer:
      'Present your unique Patient ID (PAT-XXXX) or signed PDF E-Prescription at any partner pharmacy, diagnostic lab, radiology centre, or referral hospital. Pharmacies only view medication prescriptions and labs only view test requisitions—private therapy notes stay hidden under NDPR.',
  },
  {
    question: 'Can I reschedule or cancel an upcoming appointment?',
    answer:
      'Yes. Inside the Consultations section of your Patient Portal, upcoming scheduled appointments can be rescheduled cleanly to another open date/time slot (notifying your doctor immediately) or cancelled.',
  },
];

export default function PatientFaqPage() {
  return (
    <MarketingPageShell activeSurface="marketing">
      <div className="max-w-5xl mx-auto px-4 md:px-6 pt-10 pb-20 space-y-12">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1.5 rounded-full border border-[#b1dbb8]">
            <HelpCircle className="w-3.5 h-3.5" /> PATIENT FAQS
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#080331] font-normal leading-[1.06] tracking-[-0.03em]">
            Everything patients ask before booking care.
          </h1>
          <p className="text-base text-[#222326]/80 leading-relaxed">
            Transparent answers covering safety screening, 3G connectivity, Naira payments, follow-up discounts, and medical record privacy.
          </p>
        </div>

        <InteractiveFAQAccordion
          eyebrow="ALL QUESTIONS"
          title="Answers across booking, triage, billing & prescriptions"
          faqs={PATIENT_ALL_FAQS}
        />

        <div className="bg-[#0a3922] text-white rounded-[28px] p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <h2 className="font-serif text-2xl sm:text-3xl font-normal">Still have questions?</h2>
            <p className="text-xs sm:text-sm text-[#d2f2e3]">
              Reach our support team directly or begin an instant safety-screened consultation.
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
              href="/auth?flow=signup&intent=instant"
              eventName="begin_onboarding"
              eventProps={{ surface: 'marketing', placement: 'faq_cta' }}
              className="bg-[#ff643b] text-white px-6 py-3 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Talk to a Doctor</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </TrackedLink>
          </div>
        </div>
      </div>
    </MarketingPageShell>
  );
}
