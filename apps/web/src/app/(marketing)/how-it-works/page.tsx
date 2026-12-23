import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  FileText,
  Globe,
  MessageSquare,
  PhoneCall,
  Pill,
  ShieldCheck,
  Stethoscope,
  Video,
} from 'lucide-react';
import { MarketingPageShell } from '@manga/portal-core/components/ecosystem/EcosystemChrome';
import { PortalLink } from '@manga/portal-core/components/ecosystem/PortalLink';
import { TriageSafetyMockup } from '@manga/portal-core/components/marketing/ProductScreenMockup';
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
    'Walk through the calm, guarded clinical journey from OTP signup and 8-symptom emergency screening to Instant Lobby or scheduled therapy visits, 3G Video/Audio/Chat rooms, and PAT-XXXX fulfillment.',
});

const FLOW_FAQS: FAQItem[] = [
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

export default function PatientHowItWorksPage() {
  return (
    <MarketingPageShell activeSurface="marketing">
      <div className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 pt-32 sm:pt-36 pb-24 space-y-20 sm:space-y-28">
        {/* 1. Open Editorial Hero */}
        <section className="max-w-4xl space-y-5">
          <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1.5 rounded-full border border-[#b1dbb8]">
            <Globe className="w-3.5 h-3.5" /> BROWSER-READY WORKFLOW • NO APP INSTALL
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-[58px] text-[#080331] font-normal leading-[1.04] tracking-[-0.03em]">
            A predictable care journey built for calm, real-world Nigerian medicine.
          </h1>
          <p className="text-base sm:text-lg text-[#5a5c63] leading-relaxed max-w-2xl">
            From your first tap in Chrome or Safari to picking up medication with your <span className="font-mono font-semibold text-[#080331]">PAT-XXXX</span> ID, every step prioritizes safety before payment and clarity over guesswork.
          </p>
        </section>

        {/* 2. Architectural Two-Track Care Pathway Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Track A: Instant GP Lobby */}
          <div className="lg:col-span-6 rounded-[28px] bg-[#0a3922] text-white p-7 sm:p-10 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] bg-white/15 text-[#d2f2e3] px-3 py-1 rounded-full">
                  <Stethoscope className="w-3.5 h-3.5" /> General Practitioners Only
                </span>
                <span className="font-mono text-[11px] text-[#31ce01]">~4 min avg wait</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-normal leading-[1.1] tracking-[-0.025em]">
                “Talk to Doctor Now” Live Lobby
              </h2>
              <p className="text-sm text-[#d2f2e3] leading-relaxed">
                Enter the live virtual waiting room for acute, non-emergency complaints like fever, uncomplicated malaria symptoms, coughs, UTIs, or skin rashes.
              </p>
            </div>

            <div className="bg-white/10 border border-white/15 rounded-2xl p-4 sm:p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-semibold text-white">
                  <span className="w-2 h-2 rounded-full bg-[#31ce01]" /> Live Queue Active
                </span>
                <span className="font-mono text-[10px] bg-white/15 px-2.5 py-0.5 rounded-full text-[#e1f4df]">
                  30-min room
                </span>
              </div>
              <div className="flex flex-wrap gap-2 text-[11px] text-[#e1f4df]">
                <span className="inline-flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full">
                  <Clock className="w-3 h-3" /> Real-time Ops wait estimate
                </span>
                <span className="inline-flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full">
                  <MessageSquare className="w-3 h-3" /> Video, Audio or Chat
                </span>
              </div>
            </div>
          </div>

          {/* Track B: Scheduled Calendar Visits */}
          <div className="lg:col-span-6 rounded-[28px] bg-[#ebf0f8] text-[#080331] p-7 sm:p-10 border border-[#4865ff]/20 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] bg-white text-[#4865ff] px-3 py-1 rounded-full">
                  <Calendar className="w-3.5 h-3.5" /> Mandatory for Therapy &amp; Psychiatry
                </span>
                <span className="font-mono text-[11px] text-[#4865ff]">45-min slots</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-normal leading-[1.1] tracking-[-0.025em]">
                Scheduled Calendar Visits
              </h2>
              <p className="text-sm text-[#222326]/80 leading-relaxed">
                Filter verified clinicians by specialty and spoken language, review open dates (blocked dates hidden automatically), and reserve an uninterrupted window with your specialist.
              </p>
            </div>

            <div className="bg-white border border-[#d9e2f2] rounded-2xl p-4 sm:p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <strong className="text-[#080331]">Dr. Amaka O. • Psychiatrist (MDCN)</strong>
                <span className="font-mono text-[10px] bg-[#ebf0f8] text-[#4865ff] px-2 py-0.5 rounded-full font-semibold">
                  Protected Slot
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-[10px] font-semibold">
                <span className="py-1.5 rounded-lg bg-[#f8f3eb] text-[#080331] text-center">Tue 10:00</span>
                <span className="py-1.5 rounded-lg bg-[#4865ff] text-white text-center">Wed 14:30</span>
                <span className="py-1.5 rounded-lg bg-[#f8f3eb] text-[#080331] text-center">Thu 11:00</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-[#4865ff] font-medium">
                <Bell className="w-3.5 h-3.5" /> 45-min &amp; 5-min email + push reminders included
              </div>
            </div>
          </div>
        </section>

        {/* 3. Story-Driven 4-Act Alternating Walkthrough */}
        <section className="space-y-16 sm:space-y-24">
          {/* Act 01: OTP Sign-Up & Portable Bio-Data Vault */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-4">
              <span className="font-mono text-xs font-bold text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full">
                ACT 01 • INTAKE
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal leading-[1.08] tracking-[-0.025em]">
                60-second OTP sign-up &amp; one-time medical bio-data.
              </h2>
              <p className="text-sm sm:text-base text-[#5a5c63] leading-relaxed">
                Verify your phone, email, or Patient ID with a 6-digit OTP—no password fatigue. Save your blood group, genotype, chronic conditions, and categorized allergies once so every clinician starts informed.
              </p>
              <PortalLink
                portal="legal"
                path="/telemedicine-consent"
                className="text-xs sm:text-sm font-semibold text-[#4865ff] hover:underline inline-flex items-center gap-1.5"
              >
                <span>Read Telemedicine Informed Consent</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </PortalLink>
            </div>

            <div className="lg:col-span-6 bg-white rounded-[28px] p-6 sm:p-8 border border-[#efeeeb] shadow-[0_14px_34px_rgba(75,68,57,0.06)] space-y-4 text-xs">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                <strong className="font-serif text-xl text-[#080331] font-normal">
                  Patient Health Profile
                </strong>
                <span className="font-mono text-[10px] bg-[#f8f3eb] px-2.5 py-1 rounded-full border border-[#e3ddd2]">
                  PAT-48291
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-[#f8f3eb] rounded-xl p-3">
                  <span className="text-[10px] text-[#747679] block">Blood Group</span>
                  <strong className="text-[#080331]">O+</strong>
                </div>
                <div className="bg-[#f8f3eb] rounded-xl p-3">
                  <span className="text-[10px] text-[#747679] block">Genotype</span>
                  <strong className="text-[#080331]">AA</strong>
                </div>
                <div className="bg-[#f8f3eb] rounded-xl p-3">
                  <span className="text-[10px] text-[#747679] block">Language</span>
                  <strong className="text-[#080331]">EN / YO</strong>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#ffede8] border border-[#ff643b]/35 flex items-center gap-2.5 text-[#080331]">
                <AlertTriangle className="w-4 h-4 text-[#ff643b] shrink-0" />
                <span>
                  <strong>Pinned Drug Allergy:</strong> Penicillin (Severe / Anaphylaxis)
                </span>
              </div>
            </div>
          </div>

          {/* Act 02: Full-Width Warm Peach Emergency Triage Spread */}
          <div className="rounded-[32px] bg-[#ffede8] p-6 sm:p-10 lg:p-12 border border-[#ff643b]/25 space-y-8">
            <div className="max-w-3xl space-y-3">
              <span className="font-mono text-xs font-bold text-[#ff643b] bg-white px-3 py-1 rounded-full">
                ACT 02 • SAFETY GATE (₦0 HALT)
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal leading-[1.08] tracking-[-0.025em]">
                Before we take a single Naira, we screen for emergencies.
              </h2>
              <p className="text-sm sm:text-base text-[#222326]/85 leading-relaxed">
                Every visit checks 8 acute red-flag symptoms (and clarifying free-text if pain is ambiguous). If a crisis appears, booking stops immediately at ₦0 and surfaces one-tap 112 / 767 ambulance dialers.
              </p>
            </div>
            <TriageSafetyMockup />
          </div>

          {/* Act 03: Low-Bandwidth Multi-Modal Consultation Room */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1 bg-[#080331] text-white rounded-[28px] p-6 sm:p-8 shadow-[0_18px_40px_rgba(8,3,49,0.18)] space-y-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
                <span className="inline-flex items-center gap-2 font-semibold text-[#31ce01]">
                  <span className="w-2 h-2 rounded-full bg-[#31ce01]" /> Browser Room Active
                </span>
                <span className="font-mono text-[10px] bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-full font-semibold">
                  10m wrap alert
                </span>
              </div>
              <div className="flex items-center gap-1.5 bg-white/10 p-1 rounded-full">
                <span className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-full bg-white text-[#080331] font-semibold">
                  <Video className="w-3.5 h-3.5 text-[#4865ff]" /> HD Video
                </span>
                <span className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-full text-white/75 font-semibold">
                  <PhoneCall className="w-3.5 h-3.5" /> Audio
                </span>
                <span className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-full text-white/75 font-semibold">
                  <MessageSquare className="w-3.5 h-3.5" /> 3G Chat
                </span>
              </div>
              <div className="bg-white/10 border border-white/15 rounded-2xl p-4 space-y-1.5">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#e1f4df]">
                  <Camera className="w-3.5 h-3.5 text-[#31ce01]" /> skin-rash-photo.jpg attached
                </span>
                <p className="text-[#dce1f0] leading-relaxed">
                  Weak mobile signal never terminates your visit. Drop from video to Audio or WebSocket Chat seamlessly while keeping your timer and clinical notes intact.
                </p>
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2 space-y-4">
              <span className="font-mono text-xs font-bold text-[#4865ff] bg-[#ebf0f8] px-3 py-1 rounded-full">
                ACT 03 • CHECKOUT &amp; CONSULT
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal leading-[1.08] tracking-[-0.025em]">
                Local Paystack checkout into a 3G-resilient room.
              </h2>
              <p className="text-sm sm:text-base text-[#5a5c63] leading-relaxed">
                Settle transparently in Naira via Card, Bank Transfer, or USSD (*737#, *919#, *894#). Rooms unlock precisely at your scheduled window with built-in 10m, 5m, and 30s closing countdown prompts.
              </p>
              <div className="flex flex-wrap gap-3 text-xs font-semibold text-[#080331] pt-1">
                <span className="inline-flex items-center gap-1.5 bg-white px-3.5 py-2 rounded-full border border-[#efeeeb]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0f3e17]" /> +1 hour scheduled grace window
                </span>
                <span className="inline-flex items-center gap-1.5 bg-white px-3.5 py-2 rounded-full border border-[#efeeeb]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0f3e17]" /> Zero app download required
                </span>
              </div>
            </div>
          </div>

          {/* Act 04: Signed PDF E-Prescription & PAT-XXXX Fulfillment */}
          <div className="rounded-[32px] bg-[#b1dbb8]/75 p-7 sm:p-10 lg:p-12 border border-[#0f3e17]/15 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <span className="font-mono text-xs font-bold text-[#0f3e17] bg-white px-3 py-1 rounded-full">
                ACT 04 • CONTINUITY &amp; FULFILLMENT
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal leading-[1.08] tracking-[-0.025em]">
                Leave with a signed PDF prescription &amp; one-ID counter pickup.
              </h2>
              <p className="text-sm sm:text-base text-[#0f3e17] leading-relaxed">
                Download your structured SOAP summary and MDCN-stamped PDF prescription immediately, book a 50%-off 14-day follow-up in one click, or share <span className="font-mono font-semibold">PAT-XXXX</span> at any accredited partner pharmacy, lab, or referral clinic.
              </p>
              <PortalLink
                portal="partner"
                path="/"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0a3922] hover:underline"
              >
                <span>Explore Partner Fulfillment Network</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </PortalLink>
            </div>

            <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-[#0f3e17]/10 shadow-[0_12px_28px_rgba(10,57,34,0.08)] space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-100">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17] block">
                    Signed E-Prescription
                  </span>
                  <strong className="font-serif text-lg text-[#080331] font-normal">
                    Dr. Chidi Sani • MDCN-78320
                  </strong>
                </div>
                <span className="font-mono text-[11px] font-bold bg-[#e1f4df] text-[#0f3e17] px-3 py-1 rounded-full">
                  PAT-48291
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="bg-[#f8f3eb] rounded-xl p-3 flex items-center gap-2.5">
                  <Pill className="w-4 h-4 text-[#0f3e17] shrink-0" />
                  <div>
                    <strong className="block text-[#080331]">Loratadine 10mg OD</strong>
                    <span className="text-[10px] text-[#747679]">7 Days</span>
                  </div>
                </div>
                <div className="bg-[#f8f3eb] rounded-xl p-3 flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-[#4865ff] shrink-0" />
                  <div>
                    <strong className="block text-[#080331]">SOAP Summary PDF</strong>
                    <span className="text-[10px] text-[#747679]">Saved to Records</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[#0f3e17]">
                <ShieldCheck className="w-4 h-4 text-[#31ce01]" />
                <span>Private therapy notes remain strictly shielded under NDPR.</span>
              </div>
            </div>
          </div>
        </section>

        {/* 4. FAQs */}
        <section className="max-w-5xl mx-auto w-full">
          <InteractiveFAQAccordion title="Booking & Consultation Flow FAQs" faqs={FLOW_FAQS} />
        </section>
      </div>
    </MarketingPageShell>
  );
}
