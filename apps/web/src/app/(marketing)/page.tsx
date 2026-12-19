import React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  FileText,
  FlaskConical,
  HeartPulse,
  Lock,
  MessageSquare,
  PhoneCall,
  ShieldCheck,
  Smartphone,
  Stethoscope,
  Wifi,
} from 'lucide-react';
import { MarketingPageShell } from '@manga/portal-core/components/ecosystem/EcosystemChrome';
import { PortalLink } from '@manga/portal-core/components/ecosystem/PortalLink';
import { PatientHeroScatteredCards } from '@manga/portal-core/components/marketing/PatientHeroVisualStack';
import Particles from '@manga/portal-core/components/marketing/Particles';
import { PortalCapabilitiesSummary } from '@manga/portal-core/components/marketing/PortalCapabilitiesSummary';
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
  title: 'Manga Healthcare — Talk to Verified Nigerian Doctors & Therapists Online',
  description:
    'Browser-ready Nigerian telemedicine with zero app download. Mandatory 8-symptom emergency triage gate, instant lobby or scheduled therapy slots, Video/Audio/Chat, Paystack & USSD checkout, and PDF e-prescriptions.',
});

const PATIENT_HOME_FAQS: FAQItem[] = [
  {
    question: 'Do I need to install a heavy app before talking to a doctor?',
    answer:
      'No. Manga Healthcare runs directly in Chrome, Safari, or any mobile or desktop browser on Android, iOS, Windows, or Mac. Sign up with your phone or email + 6-digit OTP and enter care immediately—with an optional unified mobile app also available.',
  },
  {
    question: 'What happens if my internet connection drops to 3G during a consultation?',
    answer:
      'Every consultation room supports encrypted Video, voice-only Audio, and lightweight Text Chat seamlessly. You can drop to Audio or Chat anytime and still upload clear clinical photos (such as a skin rash or paper lab slip) inside the conversation.',
  },
  {
    question: 'How does the mandatory 8-point emergency triage gate protect me?',
    answer:
      'Before any payment or lobby placement, you screen against 8 red-flag emergency symptoms (chest pressure, breathing distress, stroke signs, uncontrolled bleeding, loss of consciousness/seizures, severe allergy, self-harm crisis, and pregnancy emergencies). If triggered, booking halts at ₦0 and surfaces 112 / 767 ambulance dialers immediately.',
  },
  {
    question: 'How do pharmacies and labs accept my digital e-prescription?',
    answer:
      'Every finished consultation generates a signed, MDCN-stamped PDF E-Prescription tied to your unique Patient ID (PAT-XXXX). Present your PAT-XXXX or PDF at any accredited community pharmacy, diagnostic lab, radiology centre, or referral hospital in the Manga network.',
  },
  {
    question: 'What Nigerian payment channels are accepted and how do follow-up discounts work?',
    answer:
      'Checkout is powered by Paystack and Flutterwave across Nigerian Debit/Credit Cards, Direct Bank Transfers, and Bank USSD (*737#, *919#, *894#). Standard GP consultations are ₦10,000 (₦5,000 for 14-day follow-ups), and scheduled Mental Health slots are ₦15,000 (₦7,500 for follow-ups)—with no recurring subscription.',
  },
  {
    question: 'Are my medical history and therapy notes private under Nigerian law?',
    answer:
      'Yes. All records are encrypted in transit and at rest under Nigeria’s NDPA / NDPR, protected by explicit patient consent and immutable audit_log entries. Partner pharmacies only see prescriptions; diagnostic labs only see test requisitions; therapy notes stay private.',
  },
];

export default function MarketingPage() {
  return (
    <MarketingPageShell activeSurface="marketing">
      <JsonLdSchema data={buildMedicalOrganizationJsonLd('marketing')} />

      {/* 1. Open Editorial Dark Hero with Particles & Scattered Floating UI Cards */}
      <section
        data-nav-theme="dark"
        className="relative overflow-hidden pt-28 pb-16 lg:pt-48 lg:pb-32 w-full min-h-[760px] lg:min-h-[860px] bg-[#000a05] flex flex-col justify-center"
      >
        {/* Layer 1: WebGL2 Particles Background */}
        <div className="absolute inset-0 z-[1] pointer-events-none">
          <Particles
            particleColors={['#ffffff', '#bcd4ff', '#ffffff']}
            particleCount={1600}
            particleSpread={15}
            speed={0.16}
            particleBaseSize={45}
            glow={0.6}
            twinkle={0}
            moveParticlesOnHover
            hoverEffect="parallax"
            drift="forward"
            driftSpeed={1.2}
            alphaParticles
          />
        </div>

        {/* Layer 2: Scattered Floating Visual Cards (strictly under hero text & CTAs) */}
        <div className="hidden lg:block absolute inset-0 z-10 pointer-events-none">
          <PatientHeroScatteredCards variant="desktop-scattered" />
        </div>

        {/* Layer 3: Centered Hero Copy & CTAs (always above particles & cards) */}
        <div className="relative z-20 max-w-3xl mx-auto px-4 flex flex-col items-center text-center">
          <div className="bg-[radial-gradient(closest-side,rgba(0,10,5,0.78)_45%,transparent_100%)] py-6 px-4 rounded-3xl space-y-6 flex flex-col items-center">
            <h1 className="font-serif text-4xl sm:text-4xl lg:text-[56px] text-[#dddce7] font-normal leading-[1.03] tracking-[-0.03em] max-w-3xl text-center">
              Calm, licensed medical care right from your device
            </h1>

            <p className="text-[#869198] text-base sm:text-md leading-relaxed max-w-xl text-center">
              Connect instantly with MDCN-verified Nigerian doctors for everyday illness or schedule private sessions with psychiatrists, counsellors, and clinical psychologists via Video, Audio, or low-data Chat.
            </p>

            <div className="pt-6 flex flex-wrap items-center justify-center gap-3.5">
              <TrackedLink
                href="/auth?flow=signup&intent=instant"
                eventName="begin_onboarding"
                eventProps={{ surface: 'marketing', intent: 'instant', placement: 'hero' }}
                className="bg-[#ff643b] text-white px-5 py-4 rounded-full text-xs sm:text-sm font-semibold tracking-wide hover:brightness-110 transition shadow-[0_12px_24px_rgba(75,68,57,0.12)] inline-flex items-center gap-2"
              >
                <span>Talk to a Doctor Now</span>
              </TrackedLink>
              <TrackedLink
                href="/how-it-works"
                eventName="cta_click"
                eventProps={{ surface: 'marketing', action: 'how_it_works', placement: 'hero' }}
                className="bg-white/15 hover:bg-white border border-white/25 px-5 py-4 rounded-full text-xs sm:text-sm text-white hover:text-[#080331] font-semibold transition inline-flex items-center gap-2 backdrop-blur-sm"
              >
                <span>Explore How It Works</span>
              </TrackedLink>
            </div>
          </div>
        </div>

        {/* Mobile / Tablet Card Grid Below CTAs */}
        <div className="lg:hidden relative z-10">
          <PatientHeroScatteredCards variant="mobile-grid" />
        </div>
      </section>

      {/* 2. Pre-Transaction Trust Strip & Scannable Patient Portal Feature Summary */}
      <div className="space-y-14 pb-16 pt-12 lg:pb-20">
        <TrustAnchorBar role="patient" />
        <PortalCapabilitiesSummary portal="patient" />
      </div>

      {/* 3. 4-Step Care Journey + Calm Emergency Safety Spotlight (Doxy.me Clarity) */}
      <section className="max-w-6xl mx-auto px-4 md:px-6 pb-16 w-full space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4865ff] bg-[#ebf0f8] px-3.5 py-1 rounded-full">
              PREDICTABLE FOUR-STEP CARE JOURNEY
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal leading-tight">
              From 60-second intake to verified prescription—without guesswork.
            </h2>
          </div>
          <Link
            href="/how-it-works"
            className="text-xs sm:text-sm font-semibold text-[#4865ff] hover:underline shrink-0 inline-flex items-center gap-1"
          >
            Read full workflow <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              step: '01',
              title: 'Quick Intake & Medical Vault',
              desc: 'Verify phone or email with OTP. Save allergies, blood group, genotype, and chronic conditions once.',
              tone: 'bg-white border-[#efeeeb]',
              badgeTone: 'bg-[#f8f3eb] text-[#080331]',
            },
            {
              step: '02',
              title: '8-Point Emergency Check',
              desc: 'Mandatory safety screen before checkout flags acute crises early and routes directly to 112.',
              tone: 'bg-[#ffede8] border-[#ff643b]/30',
              badgeTone: 'bg-white text-[#ff643b]',
            },
            {
              step: '03',
              title: 'Paystack / USSD Checkout',
              desc: 'Pay transparently per visit in Naira via Card, Transfer, or USSD—with 50% 14-day follow-up savings.',
              tone: 'bg-[#ebf0f8] border-[#4865ff]/20',
              badgeTone: 'bg-white text-[#4865ff]',
            },
            {
              step: '04',
              title: 'Consult & PDF E-Prescription',
              desc: 'Join Video, Audio, or 3G Chat, upload photos, and download your signed PAT-XXXX prescription.',
              tone: 'bg-[#e1f4df] border-[#b1dbb8]',
              badgeTone: 'bg-white text-[#0f3e17]',
            },
          ].map((item) => (
            <div
              key={item.step}
              className={`rounded-[24px] p-6 border ${item.tone} shadow-[0_8px_20px_rgba(75,68,57,0.05)] space-y-3`}
            >
              <span className={`inline-block font-mono text-xs font-bold px-3 py-1 rounded-full ${item.badgeTone}`}>
                {item.step}
              </span>
              <h3 className="font-serif text-xl text-[#080331] font-normal leading-snug">
                {item.title}
              </h3>
              <p className="text-xs text-[#222326]/80 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Calm Safety-First Triage Spotlight */}
        <div className="bg-[#ffede8] rounded-[28px] p-6 sm:p-10 border border-[#ff643b]/30 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4 max-w-2xl">
              <div className="w-11 h-11 rounded-full bg-[#ff643b] text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <span className="text-[11px] uppercase font-semibold tracking-[0.08em] text-[#ff643b] block">
                  Safety Over Transaction Fees
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal">
                  If an emergency is detected, we stop payment and help you call 112.
                </h2>
                <p className="text-xs sm:text-sm text-[#222326]/85 leading-relaxed">
                  Remote telemedicine cannot treat chest pressure, breathing failure, stroke signs, or uncontrolled bleeding. Every patient clears this check before entering the queue or paying a Naira.
                </p>
              </div>
            </div>
            <Link
              href="/features"
              className="bg-white text-[#080331] border border-[#ff643b]/35 px-6 py-3 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#f8f3eb] shrink-0 self-start md:self-auto"
            >
              Inspect Safety Rules →
            </Link>
          </div>

          <TriageSafetyMockup />
        </div>
      </section>

      {/* 4. Asymmetric Bento Feature Grid + Interactive Care Mockup (OhMD + Begun Rhythm) */}
      <section className="max-w-6xl mx-auto px-4 md:px-6 pb-16 w-full space-y-8">
        <div className="max-w-2xl space-y-2">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1 rounded-full border border-[#b1dbb8]">
            DESIGNED AROUND REAL NIGERIAN CARE
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal leading-tight">
            Built for 3G networks, ongoing conditions, and local pharmacy handoff.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-7 bg-[#e1f4df] rounded-[24px] p-7 sm:p-8 border border-[#b1dbb8] flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Stethoscope className="w-6 h-6 text-[#0a3922]" />
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-white text-[#0f3e17] px-3 py-1 rounded-full">
                  Instant Queue or Calendar
                </span>
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal">
                &ldquo;Talk to Doctor Now&rdquo; Lobby vs. Scheduled Therapy Slots
              </h3>
              <p className="text-xs sm:text-sm text-[#0f3e17] leading-relaxed">
                Join the live waiting queue for uncomplicated malaria symptoms, fever, UTIs, or skin rashes—or browse open calendar slots for GPs and mandatory 45-minute Psychiatrist, Counsellor, and Clinical Psychologist sessions.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <TrackedLink
                href="/auth?flow=signup&intent=instant"
                eventName="begin_onboarding"
                eventProps={{ surface: 'marketing', intent: 'instant', placement: 'bento_1' }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase text-[#0a3922] bg-white px-4 py-2 rounded-full hover:bg-[#0a3922] hover:text-white transition"
              >
                Enter Instant Lobby <ArrowRight className="w-3.5 h-3.5" />
              </TrackedLink>
              <TrackedLink
                href="/auth?flow=signup&intent=schedule"
                eventName="begin_onboarding"
                eventProps={{ surface: 'marketing', intent: 'schedule', placement: 'bento_1' }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase text-[#0f3e17] px-3 py-2 hover:underline"
              >
                <Calendar className="w-3.5 h-3.5" /> Browse Therapy Calendars
              </TrackedLink>
            </div>
          </div>

          <div className="md:col-span-5 bg-white rounded-[24px] p-7 sm:p-8 border border-[#efeeeb] shadow-[0_10px_24px_rgba(75,68,57,0.06)] flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <Wifi className="w-6 h-6 text-[#ff643b]" />
              <h3 className="font-serif text-2xl text-[#080331] font-normal">
                Low-Bandwidth 3G Resilience
              </h3>
              <p className="text-xs sm:text-sm text-[#747679] leading-relaxed">
                Weak signal never ends your visit. Switch effortlessly between HD Video, Audio, and encrypted Text Chat while sharing sharp rash or lab-slip photos—supported by 10m, 5m, and 30s session wrap alerts.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#080331]">
              <MessageSquare className="w-4 h-4 text-[#0f3e17]" /> Works cleanly across Nigerian 3G / 4G
            </div>
          </div>

          <div className="md:col-span-5 bg-[#ebf0f8] rounded-[24px] p-7 sm:p-8 border border-[#4865ff]/20 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <HeartPulse className="w-6 h-6 text-[#4865ff]" />
              <h3 className="font-serif text-2xl text-[#080331] font-normal">
                Portable Medical Bio-Data Vault
              </h3>
              <p className="text-xs sm:text-sm text-[#222326]/85 leading-relaxed">
                Keep your blood group, genotype (AA/AS/SS/AC), categorized Drug/Food allergies, active medications, and surgical history accurate so every clinician starts fully informed.
              </p>
            </div>
          </div>

          <div className="md:col-span-7 bg-[#b1dbb8]/75 rounded-[24px] p-7 sm:p-8 border border-[#0f3e17]/15 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <FlaskConical className="w-6 h-6 text-[#0a3922]" />
                <span className="font-mono text-[11px] font-bold bg-white text-[#080331] px-3 py-1 rounded-full">
                  PAT-XXXX
                </span>
              </div>
              <h3 className="font-serif text-2xl text-[#080331] font-normal">
                Instant Pharmacy, Lab &amp; Referral Fulfillment via Patient ID
              </h3>
              <p className="text-xs sm:text-sm text-[#0f3e17] leading-relaxed">
                After your session, download your structured SOAP summary and signed PDF E-Prescription—or give your <span className="font-mono font-semibold">PAT-XXXX</span> ID at any accredited community pharmacy, lab, or referral clinic.
              </p>
            </div>
            <PortalLink
              portal="partner"
              path="/"
              className="text-xs font-semibold uppercase text-[#0a3922] hover:underline inline-flex items-center gap-1.5"
            >
              See how partner verification works <ArrowRight className="w-3.5 h-3.5" />
            </PortalLink>
          </div>
        </div>

        <PatientCareMockup />
      </section>

      {/* 5. Side-by-Side Standard vs. Follow-Up Pricing & Checkout Preview */}
      <section className="max-w-6xl mx-auto px-4 md:px-6 pb-16 w-full space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1 rounded-full border border-[#b1dbb8]">
              TRANSPARENT PAY-PER-VISIT NGN PRICING
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal leading-tight">
              No Beta subscriptions. Discounted follow-up care built in.
            </h2>
          </div>
          <Link
            href="/pricing"
            className="text-xs sm:text-sm font-semibold text-[#4865ff] hover:underline shrink-0"
          >
            Full pricing &amp; refund policy →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Standard Consultation Card */}
          <div className="bg-white rounded-[28px] p-8 border border-[#efeeeb] shadow-[0_12px_28px_rgba(75,68,57,0.06)] flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider bg-[#f8f3eb] text-[#080331] px-3 py-1 rounded-full">
                  Standard Consultation
                </span>
                <span className="text-[11px] font-semibold text-[#0f3e17]">
                  Instant Lobby or Scheduled
                </span>
              </div>
              <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
                <div>
                  <span className="font-serif text-4xl text-[#080331] font-normal">₦10,000</span>
                  <span className="text-xs text-[#747679] ml-1.5">General GP</span>
                </div>
                <div>
                  <span className="font-serif text-2xl text-[#4865ff] font-normal">₦15,000</span>
                  <span className="text-xs text-[#747679] ml-1.5">Therapy / Psych</span>
                </div>
              </div>
              <ul className="space-y-2 text-xs sm:text-sm text-[#222326]/85">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
                  <span>Mandatory pre-payment 8-point safety check (₦0 if halted)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
                  <span>Browser Video, Audio, or Chat + clinical photo upload</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
                  <span>Structured SOAP summary &amp; signed PDF E-Prescription</span>
                </li>
              </ul>
            </div>
            <TrackedLink
              href="/auth?flow=signup&intent=instant"
              eventName="begin_onboarding"
              eventProps={{ surface: 'marketing', plan: 'standard', placement: 'pricing_compare' }}
              className="bg-[#0a3922] text-white py-3.5 px-6 rounded-full text-xs font-semibold uppercase tracking-wider text-center block hover:bg-[#0f3e17] transition"
            >
              Book Standard Consultation
            </TrackedLink>
          </div>

          {/* Discounted 14-Day Follow-Up Card */}
          <div className="bg-[#ebf0f8] rounded-[28px] p-8 border border-[#4865ff]/25 shadow-[0_12px_28px_rgba(75,68,57,0.06)] flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider bg-white text-[#4865ff] px-3 py-1 rounded-full">
                  Discounted 14-Day Follow-Up
                </span>
                <span className="text-[11px] font-bold text-[#0f3e17] bg-[#e1f4df] px-2.5 py-0.5 rounded-full">
                  50% Off Standard Rate
                </span>
              </div>
              <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
                <div>
                  <span className="font-serif text-4xl text-[#080331] font-normal">₦5,000</span>
                  <span className="text-xs text-[#222326]/75 ml-1.5">GP Follow-Up</span>
                </div>
                <div>
                  <span className="font-serif text-2xl text-[#4865ff] font-normal">₦7,500</span>
                  <span className="text-xs text-[#222326]/75 ml-1.5">Therapy Follow-Up</span>
                </div>
              </div>
              <ul className="space-y-2 text-xs sm:text-sm text-[#222326]/90">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#4865ff] shrink-0 mt-0.5" />
                  <span>Full review of prior SOAP notes &amp; uploaded lab/scan results</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#4865ff] shrink-0 mt-0.5" />
                  <span>One-tap follow-up booking prompt immediately after consultations</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#4865ff] shrink-0 mt-0.5" />
                  <span>Pay via Paystack / Flutterwave (Card, Bank Transfer &amp; USSD)</span>
                </li>
              </ul>
            </div>
            <TrackedLink
              href="/auth?flow=signup&intent=schedule"
              eventName="begin_onboarding"
              eventProps={{ surface: 'marketing', plan: 'followup', placement: 'pricing_compare' }}
              className="bg-[#4865ff] text-white py-3.5 px-6 rounded-full text-xs font-semibold uppercase tracking-wider text-center block hover:brightness-105 transition"
            >
              Book Continuity Follow-Up
            </TrackedLink>
          </div>
        </div>

        {/* Supported Payment Rails Strip */}
        <div className="bg-white rounded-2xl px-6 py-4 border border-[#efeeeb] flex flex-wrap items-center justify-between gap-4 text-xs">
          <span className="font-semibold text-[#080331] inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0f3e17]" />
            Verified Nigerian Local Payment Methods (Paystack &amp; Flutterwave):
          </span>
          <div className="flex flex-wrap gap-2.5 font-semibold text-[#080331]">
            <span className="bg-[#f8f3eb] px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-[#4865ff]" /> Cards
            </span>
            <span className="bg-[#f8f3eb] px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#0f3e17]" /> Bank Transfer
            </span>
            <span className="bg-[#f8f3eb] px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-[#ff643b]" /> USSD (*737#, *919#, *894#)
            </span>
          </div>
        </div>

        <NigerianCheckoutMockup />
      </section>

      {/* 6. Cross-Portal Routing for Doctors & Partners */}
      <section className="max-w-6xl mx-auto px-4 md:px-6 pb-16 w-full grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        <div data-nav-theme="dark" className="bg-[#0a3922] text-white rounded-[28px] p-7 sm:p-8 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#d2f2e3]">
              PRACTICING IN NIGERIA?
            </span>
            <h3 className="font-serif text-2xl sm:text-3xl font-normal text-white">
              Join Manga as a Doctor, Therapist, or Locum
            </h3>
            <p className="text-[#cfe7d3] text-xs sm:text-sm leading-relaxed">
              Consult triage-cleared patients on your schedule, chart structured SOAP encounters, and track automated biweekly NGN payouts.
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
              Eliminate unreadable handwritten prescriptions with 1-input PAT-XXXX counter lookup, zero Beta software fees, and NDPR audit protection.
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

      {/* 7. Objection-Handling Patient FAQ + Closing CTA */}
      <section className="max-w-6xl mx-auto px-4 md:px-6 pb-14 w-full space-y-12">
        <InteractiveFAQAccordion
          title="Common Patient & Safety Questions"
          subtitle="Clear answers on browser access, 3G connectivity, NGN payments, pharmacy prescription validity, emergency triage, and NDPR privacy."
          faqs={PATIENT_HOME_FAQS}
        />

        <div data-nav-theme="dark" className="bg-[#0a3922] rounded-[32px] p-8 md:p-14 text-center text-white space-y-5">
          <div className="inline-flex items-center gap-2 bg-white/10 px-4 py-1.5 rounded-full text-xs text-[#d2f2e3]">
            <Lock className="w-3.5 h-3.5 text-[#31ce01]" />
            <span>NDPA / NDPR Encrypted • MDCN Verified Clinicians</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-5xl font-normal tracking-[-0.025em]">
            Speak with a licensed Nigerian clinician today.
          </h2>
          <p className="text-sm text-[#cfe7d3] max-w-xl mx-auto leading-relaxed">
            Sign up with OTP in under a minute, pass the 8-point safety check, and consult directly from your browser anywhere in Nigeria.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <TrackedLink
              href="/auth?flow=signup&intent=instant"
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
