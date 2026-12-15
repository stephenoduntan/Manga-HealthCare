import React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  Download,
  FileText,
  Lock,
  MessageSquare,
  PhoneCall,
  ShieldCheck,
  Stethoscope,
  Video,
  Wifi,
} from 'lucide-react';
import { MarketingPageShell } from '@manga/portal-core/components/ecosystem/EcosystemChrome';
import { PortalLink } from '@manga/portal-core/components/ecosystem/PortalLink';
import { TrustAnchorBar } from '@manga/portal-core/components/marketing/TrustAnchorBar';
import {
  InteractiveFAQAccordion,
  type FAQItem,
} from '@manga/portal-core/components/marketing/InteractiveFAQAccordion';
import {
  NigerianCheckoutMockup,
  PatientCareMockup,
  TriageSafetyMockup,
} from '@manga/portal-core/components/marketing/ProductScreenMockup';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';
import { JsonLdSchema } from '@manga/portal-core/components/marketing/JsonLdSchema';
import {
  buildMarketingMetadata,
  buildMedicalOrganizationJsonLd,
} from '@manga/portal-core/lib/seo';

export const metadata = buildMarketingMetadata({
  surface: 'marketing',
  path: '/',
  title: 'Manga Healthcare — Consult Verified Nigerian Doctors & Therapists Online',
  description:
    'Safety-first Nigerian telemedicine via video, audio, or 3G-friendly chat. Mandatory 8-symptom emergency triage gate, Paystack & USSD checkout, and pharmacy-verified PDF e-prescriptions.',
});

const PATIENT_HOME_FAQS: FAQItem[] = [
  {
    question: 'What happens if my internet connection is slow during a video consultation?',
    answer:
      'Every consultation room supports Video, voice-only Audio, and lightweight Text Chat seamlessly. If 3G bandwidth drops, you can continue consulting via chat and upload clear photos (such as skin rashes or paper lab results) directly into the encounter stream.',
  },
  {
    question: 'How does the mandatory 8-point emergency safety triage protect me?',
    answer:
      'Before any payment or queue placement, you complete a fast 8-symptom emergency screening (covering chest pain/pressure, difficulty breathing, severe bleeding, stroke symptoms, loss of consciousness/seizures, severe allergic swelling, self-harm crisis, and severe pregnancy pain/bleeding). If any red flag is triggered, booking halts at ₦0 cost and shows direct 112 / 767 ambulance dialers.',
  },
  {
    question: 'What payment methods are accepted and how do follow-up discounts work?',
    answer:
      'Checkout runs on Paystack and Flutterwave across Nigerian Debit/Credit Cards, Direct Bank Transfer, and USSD (*737#, *919#, *894#). Standard General Physician visits are ₦10,000 (₦5,000 for 14-day follow-ups), and scheduled Mental Health slots are ₦15,000 (₦7,500 for follow-ups)—with zero recurring subscriptions.',
  },
  {
    question: 'How do I fill my digital prescription or do lab tests locally?',
    answer:
      'After your session, you receive a structured summary and an MDCN-stamped PDF E-Prescription linked to your Patient ID (PAT-XXXX). Present your PAT-XXXX at any accredited community pharmacy, diagnostic lab, radiology centre, or referral hospital in our partner network.',
  },
  {
    question: 'Are my therapy notes and health records private under Nigerian law?',
    answer:
      'Yes. All intake records, photos, and consultations are encrypted in transit (TLS) and at rest under NDPA / NDPR compliance, gated by explicit patient consent, and tracked via immutable audit_log records. Pharmacies and diagnostic labs only see authorized prescriptions or lab orders—private therapy notes stay strictly hidden.',
  },
  {
    question: 'What happens if someone misses a scheduled appointment?',
    answer:
      'Every scheduled slot remains open for a 1-hour grace window past its scheduled end time. If unresolved without attendance, automated settlement applies transparent protections—refunding eligible patient amounts after applicable fault rules and issuing a 5% next-consultation discount credit when a patient attended >=10 minutes while the clinician defaulted.',
  },
];

export default function MarketingPage() {
  return (
    <MarketingPageShell activeSurface="marketing">
      <JsonLdSchema data={buildMedicalOrganizationJsonLd('marketing')} />

      {/* 1. Above-the-Fold Split Hero (5-Second Rule) */}
      <section className="max-w-6xl mx-auto px-4 md:px-6 pt-8 pb-8 w-full">
        <div className="rounded-[28px] overflow-hidden shadow-[0_16px_36px_rgba(75,68,57,0.1)] border border-[#0f3e17]/15 grid grid-cols-1 lg:grid-cols-12">
          {/* Left Panel: Keylime Wash (#e1f4df) */}
          <div className="lg:col-span-7 bg-[#e1f4df] text-[#0f3e17] p-7 sm:p-10 md:p-11 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] bg-white/85 text-[#0f3e17] px-3.5 py-1.5 rounded-full border border-[#b1dbb8]">
                FOR PATIENTS &amp; FAMILIES ACROSS NIGERIA
              </span>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[60px] text-[#0f3e17] font-normal leading-[1.04] tracking-[-0.03em]">
                Thoughtful medical care, wherever you are.
              </h1>

              <p className="text-[#222326]/90 text-base md:text-lg leading-relaxed max-w-xl">
                Consult MDCN-verified doctors, psychiatrists, counsellors, and clinical psychologists remotely via Video, Audio, or low-data Chat—backed by mandatory emergency safety screening and pharmacy-ready PDF prescriptions.
              </p>

              {/* Transparent NGN Pricing Strip Before Sign-Up */}
              <div className="bg-white/90 rounded-2xl p-3.5 sm:p-4 border border-[#b1dbb8] grid grid-cols-3 gap-2 text-center">
                <div className="bg-[#f8f3eb] rounded-xl p-2.5 border border-[#efeeeb]">
                  <div className="text-base sm:text-lg font-serif text-[#080331] font-normal">
                    ₦10,000
                  </div>
                  <div className="text-[10px] text-[#0f3e17] uppercase font-semibold">
                    General GP
                  </div>
                </div>
                <div className="bg-[#0a3922] rounded-xl p-2.5 text-white">
                  <div className="text-base sm:text-lg font-serif text-[#31ce01] font-normal">
                    ₦5,000
                  </div>
                  <div className="text-[10px] text-[#d2f2e3] uppercase font-semibold">
                    14-Day Follow-Up
                  </div>
                </div>
                <div className="bg-[#f8f3eb] rounded-xl p-2.5 border border-[#efeeeb]">
                  <div className="text-base sm:text-lg font-serif text-[#080331] font-normal">
                    ₦15,000
                  </div>
                  <div className="text-[10px] text-[#4865ff] uppercase font-semibold">
                    Therapy / Psych
                  </div>
                </div>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-3 sm:gap-4">
                <TrackedLink
                  href="/auth?intent=instant"
                  eventName="begin_onboarding"
                  eventProps={{ surface: 'marketing', intent: 'instant', placement: 'hero' }}
                  className="bg-[#ff643b] text-white px-7 py-4 rounded-full text-xs sm:text-sm font-semibold tracking-wide uppercase hover:brightness-110 transition shadow-[0_8px_24px_rgba(255,100,59,0.35)] inline-flex items-center gap-2"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span>Talk to a Doctor Now</span>
                </TrackedLink>
                <TrackedLink
                  href="/how-it-works"
                  eventName="cta_click"
                  eventProps={{ surface: 'marketing', action: 'how_it_works', placement: 'hero' }}
                  className="bg-transparent text-[#080331] hover:bg-white/70 border border-[#080331]/30 px-6 py-4 rounded-full text-xs sm:text-sm font-semibold transition inline-flex items-center gap-2"
                >
                  <span>How It Works</span>
                  <ArrowRight className="w-4 h-4 text-[#0f3e17]" />
                </TrackedLink>
              </div>
            </div>
          </div>

          {/* Right Panel: Slate Hush (#b6ced5) Live Care Loop Proof Cards */}
          <div className="lg:col-span-5 bg-[#b6ced5] p-7 sm:p-9 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between bg-white/90 rounded-2xl p-4 border border-white">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-[#0a3922] text-[#e1f4df] flex items-center justify-center font-serif text-base">
                  Dr
                </div>
                <div>
                  <strong className="text-xs text-[#080331] block">
                    4 Verified Clinical Tracks
                  </strong>
                  <span className="text-[11px] text-[#0f3e17]">
                    GP • Psychiatrist • Counsellor • Psychologist
                  </span>
                </div>
              </div>
              <ShieldCheck className="w-5 h-5 text-[#0f3e17] shrink-0" />
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-xs border border-[#efeeeb] space-y-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#ff643b] bg-[#ffede8] px-2.5 py-0.5 rounded-full inline-block">
                1. Mandatory 8-Point Emergency Gate
              </span>
              <p className="text-xs text-[#222326] leading-relaxed">
                Chest pressure, breathing distress, stroke signs, and 5 other acute flags halt booking immediately before payment and surface 112 / 767 dialers.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-xs border border-[#efeeeb] space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0f3e17]">
                  <Video className="w-3.5 h-3.5 text-[#31ce01]" /> 2. Video / Audio / Chat + Photo Upload
                </span>
                <span className="font-mono text-[10px] text-[#747679]">Encrypted</span>
              </div>
              <p className="text-xs text-[#747679] leading-relaxed">
                Switch seamlessly to voice or text chat on 3G networks and attach rash or lab photos inside the session.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-xs border border-[#efeeeb] flex items-center justify-between text-xs">
              <div>
                <div className="inline-flex items-center gap-1.5 font-semibold text-[#080331]">
                  <FileText className="w-3.5 h-3.5 text-[#4865ff]" /> 3. Signed PDF E-Prescription
                </div>
                <span className="block text-[11px] text-[#747679] mt-0.5">
                  Present your PAT-XXXX ID at accredited pharmacies &amp; labs
                </span>
              </div>
              <Download className="w-4 h-4 text-[#0a3922] shrink-0" />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Pre-Transaction Trust Anchors */}
      <div className="pb-12">
        <TrustAnchorBar role="patient" />
      </div>

      {/* 3. Safety-First Triage Interactive Spotlight */}
      <section className="max-w-6xl mx-auto px-4 md:px-6 pb-14 w-full space-y-6">
        <div className="bg-[#ffede8] rounded-[28px] p-6 sm:p-10 border border-[#ff643b]/30 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4 max-w-2xl">
              <div className="w-11 h-11 rounded-full bg-[#ff643b] text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <span className="text-[11px] uppercase font-semibold tracking-[0.08em] text-[#ff643b]">
                  Clinical Safety Over Transaction Volume
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal">
                  Every consultation starts with an 8-symptom emergency screen.
                </h2>
                <p className="text-xs sm:text-sm text-[#222326]/85 leading-relaxed">
                  Remote video consultations cannot stabilize life-threatening emergencies. Our safety gate intercepts acute red flags before you ever enter checkout.
                </p>
              </div>
            </div>
            <Link
              href="/features"
              className="bg-white text-[#080331] border border-[#ff643b]/30 px-6 py-3 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#f8f3eb] shrink-0 self-start md:self-auto"
            >
              Explore Safety Architecture →
            </Link>
          </div>

          <TriageSafetyMockup />
        </div>
      </section>

      {/* 4. Care Modes Bento Grid (Instant vs Mandatory Scheduled Therapy vs Low Bandwidth) */}
      <section className="max-w-6xl mx-auto px-4 md:px-6 pb-14 w-full space-y-6">
        <div className="max-w-2xl space-y-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            BUILT FOR ACUTE CARE &amp; MENTAL HEALTH CONTINUITY
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal">
            Choose immediate lobby care or dedicated calendar slots.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#b1dbb8] rounded-[28px] p-8 border border-[#0f3e17]/15 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <Stethoscope className="w-6 h-6 text-[#0a3922]" />
              <h3 className="font-serif text-2xl text-[#080331] font-normal">
                Instant Lobby (&ldquo;Talk to Doctor Now&rdquo;)
              </h3>
              <p className="text-xs sm:text-sm text-[#0f3e17] leading-relaxed">
                Enter the live queue for uncomplicated malaria symptoms, fever, infections, allergic skin rashes, and urgent GP reviews—with real-time position &amp; wait estimates.
              </p>
            </div>
            <TrackedLink
              href="/auth?intent=instant"
              eventName="begin_onboarding"
              eventProps={{ surface: 'marketing', intent: 'instant', placement: 'care_bento' }}
              className="text-xs font-semibold uppercase text-[#0a3922] hover:underline"
            >
              Enter Instant Lobby →
            </TrackedLink>
          </div>

          <div className="bg-[#ebf0f8] rounded-[28px] p-8 border border-[#4865ff]/20 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <Calendar className="w-6 h-6 text-[#4865ff]" />
              <h3 className="font-serif text-2xl text-[#080331] font-normal">
                Scheduled Therapy &amp; Specialist Care
              </h3>
              <p className="text-xs sm:text-sm text-[#222326]/80 leading-relaxed">
                Search verified Psychiatrists, Counsellors, Clinical Psychologists, or preferred GPs, inspect real availability calendars, and receive 45-min &amp; 5-min appointment reminders.
              </p>
            </div>
            <TrackedLink
              href="/auth?intent=schedule"
              eventName="begin_onboarding"
              eventProps={{ surface: 'marketing', intent: 'schedule', placement: 'care_bento' }}
              className="text-xs font-semibold uppercase text-[#4865ff] hover:underline"
            >
              Browse Calendar Slots →
            </TrackedLink>
          </div>

          <div className="bg-white rounded-[28px] p-8 border border-[#efeeeb] flex flex-col justify-between space-y-5 shadow-xs">
            <div className="space-y-3">
              <Wifi className="w-6 h-6 text-[#ff643b]" />
              <h3 className="font-serif text-2xl text-[#080331] font-normal">
                Low-Bandwidth Resilience
              </h3>
              <p className="text-xs sm:text-sm text-[#747679] leading-relaxed">
                Start in Video or drop to voice Audio or Text Chat at any time while uploading skin rash images or prior lab PDFs—complete with 10m, 5m, and 30s session wrap alerts.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#080331]">
              <MessageSquare className="w-4 h-4 text-[#0f3e17]" /> Resilient on 3G / Mobile Data
            </div>
          </div>
        </div>
      </section>

      {/* 5. 4-Step Care Journey + Interactive Patient UI Mockup */}
      <section className="max-w-6xl mx-auto px-4 md:px-6 pb-14 w-full space-y-8">
        <div className="bg-white rounded-[28px] p-7 sm:p-9 border border-[#efeeeb] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4865ff] block">
                END-TO-END PATIENT WORKFLOW
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal mt-1">
                Four guarded steps from OTP sign-up to prescription fulfillment.
              </h2>
            </div>
            <Link
              href="/how-it-works"
              className="text-xs font-semibold text-[#4865ff] hover:underline shrink-0"
            >
              See Detailed Walkthrough →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-[#f8f3eb]">
              <strong className="font-serif text-lg text-[#080331] font-normal block">
                1. Bio-Data &amp; Consent
              </strong>
              <span className="text-[#747679]">
                Email/Phone/ID + OTP login, NDPR consent, blood group, genotype, and allergy capture.
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-[#ffede8]">
              <strong className="font-serif text-lg text-[#080331] font-normal block">
                2. 8-Point Triage Gate
              </strong>
              <span className="text-[#747679]">
                Mandatory emergency screen prior to lobby queueing or calendar confirmation.
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-[#ebf0f8]">
              <strong className="font-serif text-lg text-[#080331] font-normal block">
                3. Paystack / USSD Pay
              </strong>
              <span className="text-[#747679]">
                Card, Direct Bank Transfer, or USSD checkout with automatic 14-day follow-up savings.
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-[#e1f4df]">
              <strong className="font-serif text-lg text-[#080331] font-normal block">
                4. Consult &amp; PDF E-Rx
              </strong>
              <span className="text-[#0f3e17]">
                Structured clinical summary, PDF prescription, and PAT-XXXX pharmacy lookup.
              </span>
            </div>
          </div>
        </div>

        <PatientCareMockup />
      </section>

      {/* 6. Transparent NGN Pricing Preview Band */}
      <section className="max-w-6xl mx-auto px-4 md:px-6 pb-14 w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5 space-y-4">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            TRANSPARENT BETA PRICING
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal leading-tight">
            Pay only when you need care—never for emergency redirects.
          </h2>
          <p className="text-sm text-[#747679] leading-relaxed">
            No monthly subscription fees during Beta. Settle cleanly in Naira via Paystack or Flutterwave, with reduced 14-day follow-up rates if you need a clinician review after starting treatment.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/pricing"
              className="bg-[#0a3922] text-white px-6 py-3 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#0f3e17] transition"
            >
              View Full Pricing &amp; Refund Policy →
            </Link>
          </div>
        </div>
        <div className="lg:col-span-7">
          <NigerianCheckoutMockup />
        </div>
      </section>

      {/* 7. Cross-Portal Routing for Doctors & Partners */}
      <section className="max-w-6xl mx-auto px-4 md:px-6 pb-14 w-full grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        <div className="bg-[#0a3922] text-white rounded-[28px] p-7 sm:p-8 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#d2f2e3]">
              PRACTICING IN NIGERIA?
            </span>
            <h3 className="font-serif text-2xl sm:text-3xl font-normal text-white">
              Join Manga as a Doctor, Therapist, or Locum
            </h3>
            <p className="text-[#cfe7d3] text-xs sm:text-sm leading-relaxed">
              See pre-triaged patients on your schedule, chart cleanly with structured SOAP templates, and receive automated biweekly NGN payouts.
            </p>
          </div>
          <div>
            <PortalLink
              portal="doctor"
              path="/"
              className="bg-white text-[#0a3922] px-5 py-2.5 rounded-full font-semibold inline-flex items-center gap-1.5 hover:bg-[#e1f4df] transition"
            >
              <span>Visit doctor.mangahealthcare.com</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </PortalLink>
          </div>
        </div>

        <div className="bg-[#b1dbb8] text-[#080331] rounded-[28px] p-7 sm:p-8 border border-[#0f3e17]/15 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17]">
              PHARMACY, LAB, RADIOLOGY OR HOSPITAL?
            </span>
            <h3 className="font-serif text-2xl sm:text-3xl font-normal text-[#080331]">
              Verify Digital Orders Using Patient ID
            </h3>
            <p className="text-[#0f3e17] text-xs sm:text-sm leading-relaxed">
              Eliminate unreadable handwritten prescriptions with 1-input PAT-XXXX counter verification, zero software fee, and NDPR audit protection.
            </p>
          </div>
          <div>
            <PortalLink
              portal="partner"
              path="/"
              className="bg-[#0a3922] text-white px-5 py-2.5 rounded-full font-semibold inline-flex items-center gap-1.5 hover:bg-[#0f3e17] transition"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Visit partner.mangahealthcare.com</span>
            </PortalLink>
          </div>
        </div>
      </section>

      {/* 8. Interactive Patient FAQ (with FAQPage JSON-LD) + Closing CTA */}
      <section className="max-w-6xl mx-auto px-4 md:px-6 pb-12 w-full space-y-12">
        <InteractiveFAQAccordion
          title="Common Patient & Safety Questions"
          subtitle="Clear answers on emergency triage, 3G connectivity, NGN payments, follow-up savings, and NDPR medical privacy."
          faqs={PATIENT_HOME_FAQS}
        />

        <div className="bg-[#0a3922] rounded-[32px] p-8 md:p-14 text-center text-white space-y-5">
          <div className="inline-flex items-center gap-2 bg-white/10 px-4 py-1.5 rounded-full text-xs text-[#d2f2e3]">
            <Lock className="w-3.5 h-3.5 text-[#31ce01]" />
            <span>NDPA / NDPR Encrypted • MDCN Verified Clinicians</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-5xl font-normal">
            Speak with a licensed Nigerian clinician today.
          </h2>
          <p className="text-sm text-[#cfe7d3] max-w-xl mx-auto leading-relaxed">
            Verify with OTP in under a minute, clear the 8-point safety check, and connect from Lagos, Abuja, Port Harcourt, or anywhere in Nigeria.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <TrackedLink
              href="/auth?intent=instant"
              eventName="begin_onboarding"
              eventProps={{ surface: 'marketing', intent: 'instant', placement: 'closing_cta' }}
              className="bg-[#ff643b] text-white px-8 py-4 rounded-full text-xs sm:text-sm font-semibold uppercase tracking-wider hover:brightness-110 transition inline-flex items-center gap-2"
            >
              <span>Talk to a Doctor Now</span>
              <ArrowRight className="w-4 h-4" />
            </TrackedLink>
            <TrackedLink
              href="/getting-started"
              eventName="cta_click"
              eventProps={{ surface: 'marketing', action: 'getting_started', placement: 'closing_cta' }}
              className="border border-white/30 text-white px-7 py-4 rounded-full text-xs sm:text-sm font-semibold hover:bg-white/10 transition"
            >
              Review Readiness Checklist
            </TrackedLink>
          </div>
        </div>
      </section>
    </MarketingPageShell>
  );
}
