import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  MessageSquare,
  Stethoscope,
} from 'lucide-react';
import { MarketingPageShell } from '@manga/portal-core/components/ecosystem/EcosystemChrome';
import { PortalLink } from '@manga/portal-core/components/ecosystem/PortalLink';
import { TriageSafetyMockup } from '@manga/portal-core/components/marketing/ProductScreenMockup';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';
import {
  InteractiveFAQAccordion,
  type FAQItem,
} from '@manga/portal-core/components/marketing/InteractiveFAQAccordion';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata = buildMarketingMetadata({
  surface: 'marketing',
  path: '/how-it-works',
  title: 'How Manga Healthcare Works — Browser Consults, Triage & Calendar Slots',
  description:
    'Walk through the 6 guarded steps from browser OTP signup and 8-symptom emergency screening to Instant Lobby or scheduled calendar booking, low-data consultation room, and PAT-XXXX fulfillment.',
});

export default function PatientHowItWorksPage() {
  const steps = [
    {
      num: '01',
      badge: 'OTP + Medical Bio-Data',
      tone: 'bg-white border-[#efeeeb]',
      title: 'OTP Sign-Up & Structured Medical Bio-Data',
      desc: 'Sign up directly in your browser using phone, email, or Patient ID (PAT-XXXX) + 6-digit OTP. Record blood group, genotype, chronic conditions, categorized drug/food/environmental allergies, active medications, and preferred language once—you can review NDPA/NDPR & Telemedicine consent immediately or prior to checkout.',
      link: { label: 'Read Telemedicine Consent', portal: 'legal' as const, path: '/telemedicine-consent' },
    },
    {
      num: '02',
      badge: 'Safety Gate (₦0 Halt)',
      tone: 'bg-[#ffede8] border-[#ff643b]/30',
      title: 'Mandatory 8-Symptom Emergency Triage Gate',
      desc: 'Every visit evaluates 8 acute red-flag symptoms (and clarifying pain questions if free-text is ambiguous). Flagged emergencies halt booking before payment and surface 112 / 767 ambulance dialers immediately.',
    },
    {
      num: '03',
      badge: 'Lobby vs. Calendar',
      tone: 'bg-[#e1f4df] border-[#b1dbb8]',
      title: 'Instant Lobby Queue vs. Scheduled Calendar Slot',
      desc: 'Choose "Talk to Doctor Now" for acute GP care in the virtual waiting room, or search verified clinicians by specialty, inspect live availability calendars, and reserve a slot (mandatory 45-min booking for Psychiatrists, Counsellors & Clinical Psychologists).',
    },
    {
      num: '04',
      badge: 'Paystack & Flutterwave',
      tone: 'bg-[#ebf0f8] border-[#4865ff]/25',
      title: 'Local Nigerian Payment & Follow-Up Savings',
      desc: 'Settle in Naira via Debit/Credit Card, Direct Bank Transfer, or USSD (*737#, *919#, *894#). Returning follow-up consultations within 14 days unlock discounted follow-up rates automatically.',
    },
    {
      num: '05',
      badge: 'Browser Room + 3G Chat',
      tone: 'bg-white border-[#efeeeb]',
      title: 'Automated Reminders & Time-Guarded Consultation Room',
      desc: 'Receive email & push reminders 45 minutes and 5 minutes before scheduled visits. Rooms open strictly at your booked window with 10m, 5m, and 30s closing alerts, plus instant Audio or Chat fallback on 3G networks.',
    },
    {
      num: '06',
      badge: 'PAT-XXXX Continuity',
      tone: 'bg-[#b1dbb8]/75 border-[#0f3e17]/15',
      title: 'PDF E-Prescription, Follow-Up & Partner Fulfillment',
      desc: 'After the call concludes (or upon leaving), book a follow-up in 1 click, download your SOAP summary & signed PDF prescription, and present PAT-XXXX at any partner pharmacy, diagnostic lab, or referral clinic.',
      link: { label: 'Explore Partner Network', portal: 'partner' as const, path: '/' },
    },
  ];

  const faqs: FAQItem[] = [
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
      <div className="max-w-6xl mx-auto px-4 md:px-6 pt-10 pb-20 space-y-16">
        {/* Open Editorial Header */}
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1.5 rounded-full border border-[#b1dbb8]">
            <Globe className="w-3.5 h-3.5" /> BROWSER-READY WORKFLOW • NO APP INSTALL
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] text-[#080331] font-normal leading-[1.05] tracking-[-0.03em]">
            Six guarded steps from first tap to prescription fulfillment.
          </h1>
          <p className="text-base sm:text-lg text-[#222326]/80 leading-relaxed">
            Built to feel as calm and predictable as an in-clinic visit—combining Doxy.me browser simplicity with non-negotiable Nigerian emergency screening and 3G fallback.
          </p>
        </div>

        {/* Instant Lobby vs Scheduled Calendar Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#e1f4df] rounded-[28px] p-8 border border-[#b1dbb8] flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Stethoscope className="w-6 h-6 text-[#0a3922]" />
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-white text-[#0f3e17] px-3 py-1 rounded-full">
                  General Practitioner Only
                </span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal">
                &ldquo;Talk to Doctor Now&rdquo; Virtual Waiting Room
              </h2>
              <p className="text-xs sm:text-sm text-[#0f3e17] leading-relaxed">
                Ideal for fever, uncomplicated malaria symptoms, coughs, UTIs, or skin rashes. Live queue position and estimated wait minutes mirror active clinician capacity in real time.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#0a3922] pt-2">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4" /> 30-min room on clinician claim
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4" /> Video, Audio or Chat
              </span>
            </div>
          </div>

          <div className="bg-[#ebf0f8] rounded-[28px] p-8 border border-[#4865ff]/25 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Calendar className="w-6 h-6 text-[#4865ff]" />
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-white text-[#4865ff] px-3 py-1 rounded-full">
                  GP &amp; Mandatory for Therapy
                </span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal">
                Scheduled Calendar Slot Booking
              </h2>
              <p className="text-xs sm:text-sm text-[#222326]/85 leading-relaxed">
                Filter verified clinicians by specialty, review open dates (blocked dates automatically excluded), pick a protected slot, and receive 45-min &amp; 5-min email and push reminders.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#4865ff] pt-2">
              <Bell className="w-4 h-4" /> Includes +1h grace window &amp; no-attendance safeguards
            </div>
          </div>
        </div>

        {/* 6 Guarded Steps Bento Timeline */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {steps.map((s) => (
            <div
              key={s.num}
              className={`rounded-[24px] p-7 border ${s.tone} shadow-[0_8px_20px_rgba(75,68,57,0.05)] flex flex-col justify-between space-y-4`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-serif text-3xl text-[#0a3922] bg-white w-12 h-12 rounded-2xl border border-[#efeeeb] flex items-center justify-center shrink-0">
                    {s.num}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider bg-white/90 text-[#080331] px-3 py-1 rounded-full border border-[#efeeeb]">
                    {s.badge}
                  </span>
                </div>
                <h3 className="font-serif text-2xl text-[#080331] font-normal leading-snug">
                  {s.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#222326]/80 leading-relaxed">{s.desc}</p>
              </div>
              {s.link && (
                <PortalLink
                  portal={s.link.portal}
                  path={s.link.path}
                  className="text-xs font-semibold text-[#4865ff] hover:underline inline-flex items-center gap-1"
                >
                  {s.link.label} <ArrowRight className="w-3.5 h-3.5" />
                </PortalLink>
              )}
            </div>
          ))}
        </div>

        <TriageSafetyMockup />

        <InteractiveFAQAccordion title="Booking & Consultation Flow FAQs" faqs={faqs} />

        <div className="bg-[#0a3922] rounded-[32px] p-8 sm:p-12 text-center text-white space-y-5">
          <h2 className="font-serif text-3xl sm:text-4xl font-normal">
            Ready to start your pre-screened consultation?
          </h2>
          <p className="text-xs sm:text-sm text-[#cfe7d3] max-w-xl mx-auto">
            No downloads, transparent NGN fees, and direct 112 safeguards every step of the way.
          </p>
          <div className="pt-1 flex flex-wrap justify-center gap-3">
            <TrackedLink
              href="/auth?flow=signup&intent=instant"
              eventName="begin_onboarding"
              eventProps={{ surface: 'marketing', intent: 'instant', placement: 'how_it_works' }}
              className="bg-[#ff643b] text-white px-8 py-4 rounded-full text-xs sm:text-sm font-semibold uppercase tracking-wider inline-flex items-center gap-2 hover:brightness-110 transition"
            >
              <span>Talk to a Doctor Now</span>
              <ArrowRight className="w-4 h-4" />
            </TrackedLink>
            <Link
              href="/pricing"
              className="bg-white text-[#080331] px-7 py-4 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#e1f4df] transition"
            >
              <CheckCircle2 className="w-4 h-4 text-[#0f3e17]" /> View Transparent Pricing
            </Link>
          </div>
        </div>
      </div>
    </MarketingPageShell>
  );
}
