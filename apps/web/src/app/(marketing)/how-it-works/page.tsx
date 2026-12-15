import React from 'react';
import Link from 'next/link';
import { ArrowRight, Bell, Calendar, CheckCircle2, Clock, Stethoscope } from 'lucide-react';
import { MarketingPageShell } from '@manga/portal-core/components/ecosystem/EcosystemChrome';
import { PortalLink } from '@manga/portal-core/components/ecosystem/PortalLink';
import { TriageSafetyMockup } from '@manga/portal-core/components/marketing/ProductScreenMockup';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';
import { InteractiveFAQAccordion } from '@manga/portal-core/components/marketing/InteractiveFAQAccordion';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata = buildMarketingMetadata({
  surface: 'marketing',
  path: '/how-it-works',
  title: 'How Manga Healthcare Works — Triage, Lobby & Scheduled Visits',
  description:
    'Walk through the 6 guarded steps from OTP signup and 8-symptom emergency screening to Instant Lobby or scheduled calendar booking, consultation room, and PAT-XXXX fulfillment.',
});

export default function PatientHowItWorksPage() {
  const steps = [
    {
      num: '01',
      title: 'OTP Sign-Up & Structured Medical Bio-Data',
      desc: 'Sign up with email, phone, or Patient ID (PAT-XXXX) + 6-digit OTP. Record blood group, genotype, chronic conditions, categorized drug/food/environmental allergies, active medications, and preferred language once—you can review NDPA/NDPR & Telemedicine consent immediately or before finalizing checkout.',
      link: { label: 'Read Telemedicine Consent', portal: 'legal' as const, path: '/telemedicine-consent' },
    },
    {
      num: '02',
      title: 'Mandatory 8-Symptom Emergency Triage Gate',
      desc: 'Every visit evaluates 8 red-flag symptoms (and clarifying pain questions if free-text is ambiguous). Flagged emergencies halt booking before payment and surface 112 / 767 ambulance dialers.',
    },
    {
      num: '03',
      title: 'Instant Lobby Queue vs. Scheduled Calendar Slot',
      desc: 'Choose "Talk to Doctor Now" for acute GP care in the instant lobby, or search verified clinicians by specialty, view live weekly availability calendars, and reserve a time slot (mandatory 45-min slots for Psychiatrists, Counsellors & Clinical Psychologists).',
    },
    {
      num: '04',
      title: 'Paystack & Flutterwave Local Settlement',
      desc: 'Complete NGN payment via Debit Card, Bank Transfer, or USSD (*737#, *919#, *894#). Returning follow-up consultations within 14 days unlock discounted follow-up rates.',
    },
    {
      num: '05',
      title: 'Automated Reminders & Time-Guarded Consultation Room',
      desc: 'Receive email & push reminders 45 minutes and 5 minutes before scheduled visits. Rooms open strictly at your scheduled slot window with 10m, 5m, and 30s closing prompts plus a 1-hour grace window.',
    },
    {
      num: '06',
      title: 'PDF E-Prescription, Follow-Up & Partner Fulfillment',
      desc: 'After the call concludes (or upon leaving), book a follow-up in 1 click, download your SOAP summary & signed PDF prescription, and present PAT-XXXX at any partner pharmacy, diagnostic lab, or referral clinic.',
      link: { label: 'Explore Partner Network', portal: 'partner' as const, path: '/' },
    },
  ];

  const faqs = [
    {
      question: 'Why must Psychiatrist, Counsellor, and Psychologist sessions be scheduled?',
      answer:
        'Mental health care requires uninterrupted 45-minute preparation, privacy, and continuity with the same specialist. Enforcing scheduled calendar slots prevents rushed drop-in queues.',
    },
    {
      question: 'Can I enter my scheduled consultation room early?',
      answer:
        'Scheduled rooms stay locked until the exact booked date and time so clinicians can conclude prior visits cleanly. Automated email and push reminders notify both you and your clinician 45 minutes and 5 minutes prior.',
    },
    {
      question: 'Can I cancel or reschedule a scheduled appointment?',
      answer:
        'Yes. From your Consultations & Appointments hub inside the patient portal, upcoming appointments can be rescheduled to another open slot with the clinician (notifying them promptly) or cancelled to release the slot.',
    },
  ];

  return (
    <MarketingPageShell activeSurface="marketing">
      <div className="max-w-5xl mx-auto px-4 md:px-6 py-12 space-y-12">
        <div className="space-y-3 max-w-3xl">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1 rounded-full border border-[#b1dbb8]">
            HOW MANGA HEALTHCARE WORKS
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#080331] font-normal leading-tight">
            Six guarded steps from first tap to prescription fulfillment.
          </h1>
          <p className="text-sm sm:text-base text-[#747679] leading-relaxed">
            Built to balance fast access with non-negotiable Nigerian clinical safety rules and low-bandwidth resilience.
          </p>
        </div>

        {/* Instant Lobby vs Scheduled Calendar Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#e1f4df] rounded-[28px] p-7 border border-[#b1dbb8] space-y-3">
            <div className="flex items-center justify-between">
              <Stethoscope className="w-6 h-6 text-[#0a3922]" />
              <span className="text-[10px] font-semibold uppercase tracking-wider bg-white text-[#0f3e17] px-3 py-1 rounded-full">
                General Practitioner Only
              </span>
            </div>
            <h2 className="font-serif text-2xl text-[#080331] font-normal">
              &ldquo;Talk to Doctor Now&rdquo; Instant Lobby
            </h2>
            <p className="text-xs sm:text-sm text-[#0f3e17] leading-relaxed">
              Ideal for fever, malaria symptoms, coughs, UTIs, or skin rashes. Live queue position and estimated wait minutes mirror active clinician capacity in real time.
            </p>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0a3922] pt-1">
              <Clock className="w-4 h-4" /> 30-minute consultation window upon clinician claim
            </div>
          </div>

          <div className="bg-[#ebf0f8] rounded-[28px] p-7 border border-[#4865ff]/25 space-y-3">
            <div className="flex items-center justify-between">
              <Calendar className="w-6 h-6 text-[#4865ff]" />
              <span className="text-[10px] font-semibold uppercase tracking-wider bg-white text-[#4865ff] px-3 py-1 rounded-full">
                GP &amp; Mandatory for Therapy
              </span>
            </div>
            <h2 className="font-serif text-2xl text-[#080331] font-normal">
              Scheduled Calendar Booking
            </h2>
            <p className="text-xs sm:text-sm text-[#222326] leading-relaxed">
              Filter verified clinicians by specialty, review open dates (blocked dates automatically excluded), pick a slot, and get 45-min &amp; 5-min push + email reminders.
            </p>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#4865ff] pt-1">
              <Bell className="w-4 h-4" /> Includes +1h grace window &amp; no-attendance safeguards
            </div>
          </div>
        </div>

        {/* 6 Steps */}
        <div className="space-y-4">
          {steps.map((s) => (
            <div
              key={s.num}
              className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
            >
              <div className="flex items-start gap-5">
                <span className="font-serif text-3xl text-[#0a3922] bg-[#e1f4df] w-14 h-14 rounded-2xl flex items-center justify-center shrink-0">
                  {s.num}
                </span>
                <div className="space-y-1">
                  <h3 className="font-serif text-2xl text-[#080331] font-normal">{s.title}</h3>
                  <p className="text-xs sm:text-sm text-[#747679] leading-relaxed">{s.desc}</p>
                </div>
              </div>
              {s.link && (
                <PortalLink
                  portal={s.link.portal}
                  path={s.link.path}
                  className="text-xs font-semibold text-[#4865ff] hover:underline shrink-0"
                >
                  {s.link.label} →
                </PortalLink>
              )}
            </div>
          ))}
        </div>

        <TriageSafetyMockup />

        <InteractiveFAQAccordion title="Booking & Consultation Flow FAQs" faqs={faqs} />

        <div className="text-center pt-2 flex flex-wrap justify-center gap-3">
          <TrackedLink
            href="/auth?intent=instant"
            eventName="begin_onboarding"
            eventProps={{ surface: 'marketing', intent: 'instant', placement: 'how_it_works' }}
            className="bg-[#ff643b] text-white px-8 py-4 rounded-full text-xs sm:text-sm font-semibold uppercase tracking-wider inline-flex items-center gap-2"
          >
            <span>Start Your Consultation</span>
            <ArrowRight className="w-4 h-4" />
          </TrackedLink>
          <Link
            href="/pricing"
            className="bg-white border border-neutral-200 text-[#080331] px-7 py-4 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#e1f4df]"
          >
            <CheckCircle2 className="w-4 h-4 text-[#0f3e17]" /> View Transparent Pricing
          </Link>
        </div>
      </div>
    </MarketingPageShell>
  );
}
