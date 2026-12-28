import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  MessageSquare,
  Mic,
  PhoneCall,
  PhoneOff,
  Pill,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  UserCheck,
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
      {/* 1. Open Editorial Hero */}
      <section className="w-full bg-white pt-36 sm:pt-44 pb-16 sm:pb-20 px-4 md:px-8">
        <div className="max-w-7xl flex flex-col items-center mx-auto space-y-12 sm:space-y-10 text-center">
          <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17]">
            How it Works
          </span>
          <h1 className="max-w-4xl font-serif text-4xl sm:text-5xl lg:text-[58px] text-[#080331] font-normal leading-[1.04] tracking-[-0.03em]">
            From symptom check to prescription in a few calm steps.
          </h1>
          <p className="text-base sm:text-lg text-[#5a5c63] leading-relaxed max-w-2xl">
            Built for everyday care without clinic waiting rooms supporting both instant consultations and mandatory scheduled slots for therapy.
          </p>

          {/* Doxy-Inspired Frosted Ongoing Consultation Session Frame */}
          <div className="mt-12 sm:mt-14 w-full max-w-6xl mx-auto rounded-xl bg-[#747679]/10 p-2.5 sm:p-3.5 ">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-3.5 items-stretch">
              {/* Left Sidebar: Active Clinician & Patient Context */}
              <div className="lg:col-span-4 rounded-xl bg-white border border-[#efeeeb] p-4 sm:p-5 flex flex-col justify-between gap-4 text-left">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#f1efe9]">
                    <span className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#0f3e17]">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#31ce01] opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-[#31ce01]" />
                      </span>
                      Ongoing Consultation
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-[#080331] bg-[#f8f3eb] px-2.5 py-0.5 rounded-full border border-[#e6e3dc]">
                      18:42
                    </span>
                  </div>

                  <div className="space-y-1">
                    <strong className="font-serif text-lg sm:text-xl text-[#080331] font-normal block leading-tight">
                      Dr. Amina Adesina
                    </strong>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5a5c63]">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#0f3e17]" />
                      MDCN-64129 • General Practice
                    </span>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#080331]">Tunde Adebayo</span>
                      <span className="font-mono text-[#0f3e17] bg-[#e1f4df] px-2 py-0.5 rounded-full font-semibold">
                        PAT-48291
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-[#080331]">
                      <span className="bg-[#f8f3eb] border border-[#e6e3dc] px-2.5 py-1 rounded-full">
                        Blood O+
                      </span>
                      <span className="bg-[#f8f3eb] border border-[#e6e3dc] px-2.5 py-1 rounded-full">
                        Genotype AA
                      </span>
                      <span className="bg-[#e1f4df] text-[#0f3e17] px-2.5 py-1 rounded-full">
                        8/8 Triage Cleared
                      </span>
                    </div>
                    <div className="rounded-xl bg-[#ffede8] border border-[#ff643b]/30 px-3 py-2 flex items-center gap-2 text-[11px] text-[#080331]">
                      <AlertTriangle className="w-3.5 h-3.5 text-[#ff643b] shrink-0" />
                      <span>
                        <strong>Allergy:</strong> Penicillin — Severe
                      </span>
                    </div>
                  </div>
                </div>

                {/* In-Call Chat & Live e-Rx Card */}
                <div className="bg-[#f8f3eb] rounded-2xl p-3.5 border border-[#ece7dc] space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold text-[#080331]">
                      <Camera className="w-3.5 h-3.5 text-[#4865ff]" />
                      skin-rash-forearm.jpg
                    </span>
                    <span className="text-[10px] text-[#747679]">14:12</span>
                  </div>
                  <div className="h-px bg-[#e6e3dc]" />
                  <div className="flex items-center gap-2 text-[11px] text-[#0f3e17]">
                    <Pill className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      <strong>Drafting e-Rx:</strong> Loratadine 10mg OD • 7 Days
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Panel: Live Video Feed */}
              <div className="lg:col-span-8 relative rounded-xl overflow-hidden bg-[#0a3922] min-h-[300px] sm:min-h-[420px] lg:min-h-[470px]">
                <img
                  src="/images/marketing/ongoing-consultation-call.jpg"
                  alt="Ongoing telemedicine video consultation with a licensed Manga Healthcare physician"
                  className="w-full h-full object-cover object-[70%_20%] absolute inset-0"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-black/15 pointer-events-none" />

                {/* Top-Left Floating Status Pill */}
                {/* <div className="absolute top-3.5 left-3.5 sm:top-4 sm:left-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/45 backdrop-blur-md text-white border border-white/15 text-[11px] font-medium">
                  <span className="w-2 h-2 rounded-full bg-[#31ce01]" />
                  <span>NDPR Encrypted • HD Video (3G Adaptive)</span>
                </div> */}

                {/* Left-Side Patient PiP Tile (keeps physician portrait unobstructed) */}
                <div className="absolute top-3.5 left-3.5 sm:top-4 sm:left-4 rounded-xl bg-[#080331]/85 backdrop-blur-md border border-white/20 p-2.5 sm:p-3 text-left text-white shadow-lg w-32 sm:w-40 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-[#e1f4df] text-[#0a3922] text-[10px] font-bold flex items-center justify-center shrink-0">
                      TA
                    </span>
                    <div className="min-w-0 leading-tight">
                      <span className="text-[11px] font-semibold block truncate">
                        You (Tunde A.)
                      </span>
                      <span className="font-mono text-[9px] text-white/70 block">
                        PAT-48291
                      </span>
                    </div>
                  </div>
                  <div className="flex items-end gap-1 h-2.5" aria-hidden="true">
                    <span className="w-1 h-1.5 rounded-full bg-[#31ce01]" />
                    <span className="w-1 h-2.5 rounded-full bg-[#31ce01]" />
                    <span className="w-1 h-2 rounded-full bg-[#31ce01]" />
                    <span className="w-1 h-1 rounded-full bg-[#31ce01]/70" />
                    <span className="text-[9px] text-white/75 ml-1 leading-none">Speaking</span>
                  </div>
                </div>

                {/* Bottom-Center Floating Glass Call-Control Dock */}
                <div className="absolute bottom-3.5 sm:bottom-5 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur-md border border-white/60 shadow-lg rounded-full px-3 sm:px-4 py-2 inline-flex items-center gap-2 sm:gap-2.5 max-w-[94%]">
                  <span
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#f8f3eb] text-[#080331] flex items-center justify-center shrink-0"
                    title="Microphone On"
                  >
                    <Mic className="w-4 h-4" />
                  </span>
                  <span
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#e1f4df] text-[#0a3922] flex items-center justify-center shrink-0"
                    title="Camera On"
                  >
                    <Video className="w-4 h-4" />
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#f8f3eb] text-[#080331] text-[11px] font-semibold whitespace-nowrap">
                    <MessageSquare className="w-3.5 h-3.5 text-[#4865ff]" />
                  </span>
                  <span
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#f8f3eb] text-[#080331] flex items-center justify-center shrink-0"
                    title="Upload Clinical Photo"
                  >
                    <Camera className="w-4 h-4" />
                  </span>
                  <span
                    className="w-9 h-8 sm:w-11 sm:h-9 rounded-full bg-[#e53935] text-white flex items-center justify-center shrink-0"
                    title="End Consultation"
                  >
                    <PhoneOff className="w-4 h-4" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
      </section>

      <div className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 pt-16 sm:pt-24 pb-24 space-y-20 sm:space-y-28">
        {/* 2. Architectural Two-Track Care Pathway Split */}
        <section className="hidden grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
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

        {/* 3. Process Section (Doxy Homepage Sticky Split-Card Stack) */}
        <section className="space-y-12 sm:space-y-16">
          <div className="max-w-3xl mx-auto flex flex-col items-center space-y-8 text-center">
            <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17]">
              The Process
            </span>
            <h3 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-[#080331] font-normal leading-[1.04] tracking-[-0.03em]">
              From symptom check to prescription, built around your safety.
            </h3>
            <p className="text-base sm:text-lg text-[#5a5c63] leading-relaxed max-w-2xl">
              Every consultation begins with a clinical safety screen before you ever pay a fee, ensuring urgent emergencies are directed to immediate physical care while everyday health needs are handled quickly online.
            </p>
          </div>

          <div className="flex flex-col gap-8 w-full">
            {/* Step 01: OTP Sign-Up & Portable Bio-Data Vault */}
            <article className="bg-white rounded-xl border border-[#e8e5de] shadow-[0_14px_36px_rgba(75,68,57,0.06)] px-4 py-6 sm:px-6 sm:py-8 flex flex-col lg:flex-row items-stretch gap-6 lg:gap-8 w-full lg:sticky lg:top-24">
              <div className="lg:w-[38%] p-3 sm:p-6 flex flex-col justify-between gap-6 text-left">
                <div className="space-y-3.5">
                  <div className="flex items-center gap-3">
                    {/* <span className="w-11 h-11 rounded-2xl bg-[#e1f4df] text-[#0f3e17] flex items-center justify-center shrink-0">
                      <UserCheck className="w-5 h-5" />
                    </span> */}
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#747679]">
                      Step 1 • Intake
                    </span>
                  </div>
                  <h2 className="font-serif text-2xl sm:text-[28px] text-[#080331] font-normal leading-[1.15] tracking-[-0.02em]">
                    60-second OTP sign-up &amp; one-time medical bio-data.
                  </h2>
                  <p className="text-sm sm:text-[15px] text-[#5e5e5e] leading-[1.5]">
                    Verify your phone, email, or Patient ID with a 6-digit OTP—no password fatigue. Save your blood group, genotype, chronic conditions, and categorized allergies once so every clinician starts informed.
                  </p>
                </div>

                <div className="space-y-3 pt-4 border-t border-[#f1efe9]">
                  <ul className="space-y-2.5">
                    <li className="flex items-center gap-2.5 text-[14px] text-[#232323]">
                      <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0" />
                      <span>6-digit OTP verification</span>
                    </li>
                    <li className="flex items-center gap-2.5 text-[14px] text-[#232323]">
                      <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0" />
                      <span>Blood group &amp; genotype saved once</span>
                    </li>
                    <li className="flex items-center gap-2.5 text-[14px] text-[#232323]">
                      <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0" />
                      <span>Categorized drug &amp; food allergies</span>
                    </li>
                    <li className="flex items-center gap-2.5 text-[14px] text-[#232323]">
                      <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0" />
                      <span>NDPA / NDPR telemedicine consent</span>
                    </li>
                  </ul>
                  <PortalLink
                    portal="legal"
                    path="/telemedicine-consent"
                    className="text-xs sm:text-sm font-semibold text-[#4865ff] hover:underline inline-flex items-center gap-1.5 pt-1"
                  >
                    <span>Read Telemedicine Informed Consent</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </PortalLink>
                </div>
              </div>

              <div className="lg:w-[62%] rounded-xl bg-[#f8f3eb] p-5 sm:p-8 flex flex-col justify-center overflow-hidden">
                <div className="bg-white rounded-xl p-5 sm:p-7 border border-[#e6e3dc] shadow-[0_12px_28px_rgba(75,68,57,0.06)] space-y-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-100">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17] mb-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#31ce01]" /> OTP Verified
                      </span>
                      <strong className="font-serif text-xl text-[#080331] font-normal block">
                        Patient Health Profile
                      </strong>
                    </div>
                    <span className="font-mono text-[11px] bg-[#f8f3eb] px-3 py-1 rounded-full border border-[#e3ddd2] font-semibold">
                      PAT-48291
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="bg-[#f8f3eb] rounded-xl p-3">
                      <span className="text-[10px] text-[#747679] block">Blood Group</span>
                      <strong className="text-sm text-[#080331]">O+</strong>
                    </div>
                    <div className="bg-[#f8f3eb] rounded-xl p-3">
                      <span className="text-[10px] text-[#747679] block">Genotype</span>
                      <strong className="text-sm text-[#080331]">AA</strong>
                    </div>
                    <div className="bg-[#f8f3eb] rounded-xl p-3">
                      <span className="text-[10px] text-[#747679] block">Language</span>
                      <strong className="text-sm text-[#080331]">EN / YO</strong>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    <span className="bg-[#ebf0f8] text-[#080331] px-3 py-1 rounded-full font-medium">
                      Chronic Conditions: Mild Asthma
                    </span>
                    <span className="bg-[#e1f4df] text-[#0f3e17] px-3 py-1 rounded-full font-medium">
                      NDPR Consent Active
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#ffede8] border border-[#ff643b]/35 flex items-center gap-2.5 text-[#080331]">
                    <AlertTriangle className="w-4 h-4 text-[#ff643b] shrink-0" />
                    <span>
                      <strong>Pinned Drug Allergy:</strong> Penicillin (Severe / Anaphylaxis)
                    </span>
                  </div>
                </div>
              </div>
            </article>

            {/* Step 2: Emergency Safety Gate (₦0 Halt) */}
            <article className="bg-white rounded-xl border border-[#e8e5de] shadow-[0_14px_36px_rgba(75,68,57,0.06)] px-4 py-6 sm:px-6 sm:py-8 flex flex-col lg:flex-row items-stretch gap-6 lg:gap-8 w-full lg:sticky lg:top-28">
              <div className="lg:w-[38%] p-3 sm:p-6 flex flex-col justify-between gap-6 text-left">
                <div className="space-y-3.5">
                  <div className="flex items-center gap-3">
                    {/* <span className="w-11 h-11 rounded-2xl bg-[#ffede8] text-[#ff643b] flex items-center justify-center shrink-0">
                      <ShieldAlert className="w-5 h-5" />
                    </span> */}
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#747679]">
                      Step 2 • Safety Gate
                    </span>
                  </div>
                  <h2 className="font-serif text-2xl sm:text-[28px] text-[#080331] font-normal leading-[1.15] tracking-[-0.02em]">
                    Before we take a single Naira, we screen for emergencies.
                  </h2>
                  <p className="text-sm sm:text-[15px] text-[#5e5e5e] leading-[1.5]">
                    Every visit checks 8 acute red-flag symptoms (and clarifying free-text if pain is ambiguous). If a crisis appears, booking stops immediately at ₦0 and surfaces one-tap 112 / 767 ambulance dialers.
                  </p>
                </div>

                <div className="space-y-3 pt-4 border-t border-[#f1efe9]">
                  <ul className="space-y-2.5">
                    <li className="flex items-center gap-2.5 text-[14px] text-[#232323]">
                      <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0" />
                      <span>8 acute red-flag symptom checks</span>
                    </li>
                    <li className="flex items-center gap-2.5 text-[14px] text-[#232323]">
                      <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0" />
                      <span>Clarifying prompt for ambiguous pain</span>
                    </li>
                    <li className="flex items-center gap-2.5 text-[14px] text-[#232323]">
                      <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0" />
                      <span>Immediate ₦0 halt on emergencies</span>
                    </li>
                    <li className="flex items-center gap-2.5 text-[14px] text-[#232323]">
                      <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0" />
                      <span>One-tap 112 &amp; 767 ambulance dialers</span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="lg:w-[62%] rounded-xl bg-[#ffede8] p-5 sm:p-8 flex flex-col justify-center overflow-hidden">
                <TriageSafetyMockup />
              </div>
            </article>

            {/* Step 3: Checkout & Low-Bandwidth Multi-Modal Consultation Room */}
            <article className="bg-white rounded-xl border border-[#e8e5de] shadow-[0_14px_36px_rgba(75,68,57,0.06)] px-4 py-6 sm:px-6 sm:py-8 flex flex-col lg:flex-row items-stretch gap-6 lg:gap-8 w-full lg:sticky lg:top-32">
              <div className="lg:w-[38%] p-3 sm:p-6 flex flex-col justify-between gap-6 text-left">
                <div className="space-y-3.5">
                  <div className="flex items-center gap-3">
                    {/* <span className="w-11 h-11 rounded-2xl bg-[#ebf0f8] text-[#4865ff] flex items-center justify-center shrink-0">
                      <CreditCard className="w-5 h-5" />
                    </span> */}
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#747679]">
                      Step 3 • Checkout &amp; Consult
                    </span>
                  </div>
                  <h2 className="font-serif text-2xl sm:text-[28px] text-[#080331] font-normal leading-[1.15] tracking-[-0.02em]">
                    Local Paystack checkout into a 3G-resilient room.
                  </h2>
                  <p className="text-sm sm:text-[15px] text-[#5e5e5e] leading-[1.5]">
                    Settle transparently in Naira via Card, Bank Transfer, or USSD (*737#, *919#, *894#). Rooms unlock precisely at your scheduled window with built-in 10m, 5m, and 30s closing countdown prompts.
                  </p>
                </div>

                <div className="space-y-3 pt-4 border-t border-[#f1efe9]">
                  <ul className="space-y-2.5">
                    <li className="flex items-center gap-2.5 text-[14px] text-[#232323]">
                      <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0" />
                      <span>Paystack Card, Transfer &amp; USSD</span>
                    </li>
                    <li className="flex items-center gap-2.5 text-[14px] text-[#232323]">
                      <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0" />
                      <span>Seamless HD Video, Audio &amp; 3G Chat</span>
                    </li>
                    <li className="flex items-center gap-2.5 text-[14px] text-[#232323]">
                      <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0" />
                      <span>In-room clinical photo attachments</span>
                    </li>
                    <li className="flex items-center gap-2.5 text-[14px] text-[#232323]">
                      <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0" />
                      <span>+1 hour scheduled grace window</span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="lg:w-[62%] rounded-xl bg-[#ebf0f8] p-5 sm:p-8 flex flex-col justify-center gap-4 overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl px-4 py-3 border border-[#d9e2f2] text-xs">
                  <span className="inline-flex items-center gap-2 font-semibold text-[#080331]">
                    <CheckCircle2 className="w-4 h-4 text-[#31ce01]" />
                    Paystack Verified • ₦7,500
                  </span>
                  <span className="font-mono text-[10px] text-[#4865ff] bg-[#ebf0f8] px-2.5 py-1 rounded-full font-semibold">
                    USSD / Transfer / Card
                  </span>
                </div>

                <div className="bg-[#080331] text-white rounded-2xl p-5 sm:p-6 shadow-[0_18px_40px_rgba(8,3,49,0.18)] space-y-5 text-xs">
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
              </div>
            </article>

            {/* Step 4: Signed PDF E-Prescription & PAT-XXXX Fulfillment */}
            <article className="bg-white rounded-xl border border-[#e8e5de] shadow-[0_14px_36px_rgba(75,68,57,0.06)] px-4 py-6 sm:px-6 py-8 flex flex-col lg:flex-row items-stretch gap-6 lg:gap-8 w-full lg:sticky lg:top-36">
              <div className="lg:w-[38%] p-3 sm:p-6 flex flex-col justify-between gap-6 text-left">
                <div className="space-y-3.5">
                  <div className="flex items-center gap-3">
                    {/* <span className="w-11 h-11 rounded-2xl bg-[#e1f4df] text-[#0a3922] flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </span> */}
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#747679]">
                      Step 4 • Continuity &amp; Fulfillment
                    </span>
                  </div>
                  <h2 className="font-serif text-2xl sm:text-[28px] text-[#080331] font-normal leading-[1.15] tracking-[-0.02em]">
                    Leave with a signed PDF prescription &amp; one-ID counter pickup.
                  </h2>
                  <p className="text-sm sm:text-[15px] text-[#5e5e5e] leading-[1.5]">
                    Download your structured SOAP summary and MDCN-stamped PDF prescription immediately, book a 50%-off 14-day follow-up in one click, or share <span className="font-mono font-semibold text-[#080331]">PAT-XXXX</span> at any accredited partner pharmacy, lab, or referral clinic.
                  </p>
                </div>

                <div className="space-y-3 pt-4 border-t border-[#f1efe9]">
                  <ul className="space-y-2.5">
                    <li className="flex items-center gap-2.5 text-[14px] text-[#232323]">
                      <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0" />
                      <span>MDCN-stamped PDF e-prescription</span>
                    </li>
                    <li className="flex items-center gap-2.5 text-[14px] text-[#232323]">
                      <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0" />
                      <span>Structured SOAP visit summary</span>
                    </li>
                    <li className="flex items-center gap-2.5 text-[14px] text-[#232323]">
                      <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0" />
                      <span>50%-off 14-day follow-up window</span>
                    </li>
                    <li className="flex items-center gap-2.5 text-[14px] text-[#232323]">
                      <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0" />
                      <span>PAT-XXXX pharmacy &amp; lab pickup</span>
                    </li>
                  </ul>
                  <PortalLink
                    portal="partner"
                    path="/"
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0a3922] hover:underline pt-1"
                  >
                    <span>Explore Partner Fulfillment Network</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </PortalLink>
                </div>
              </div>

              <div className="lg:w-[62%] rounded-xl bg-[#e1f4df]/75 p-5 sm:p-8 flex flex-col justify-center overflow-hidden">
                <div className="bg-white rounded-2xl p-6 border border-[#0f3e17]/10 shadow-[0_12px_28px_rgba(10,57,34,0.08)] space-y-4 text-xs">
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
                  <div className="rounded-xl bg-[#e1f4df]/55 border border-[#b1dbb8]/70 px-3.5 py-2.5 flex items-center gap-2 text-[11px] text-[#0f3e17]">
                    <ShieldCheck className="w-4 h-4 text-[#31ce01] shrink-0" />
                    <span>Private therapy notes remain strictly shielded under NDPR.</span>
                  </div>
                </div>
              </div>
            </article>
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
