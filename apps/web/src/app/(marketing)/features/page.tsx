import React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Calendar,
  Camera,
  CheckCircle2,
  CreditCard,
  FileText,
  HeartPulse,
  Lock,
  QrCode,
  ShieldAlert,
  Stethoscope,
  Video,
} from 'lucide-react';
import { MarketingPageShell } from '@manga/portal-core/components/ecosystem/EcosystemChrome';
import { PatientDashboardPreviewMockup } from '@manga/portal-core/components/marketing/ProductScreenMockup';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';
import { PortalLink } from '@manga/portal-core/components/ecosystem/PortalLink';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata = buildMarketingMetadata({
  surface: 'marketing',
  path: '/features',
  title: 'Patient Products — Bio-Data Vault, Video/Chat & PDF E-Prescriptions',
  description:
    'Explore Manga Healthcare patient products: 8-point emergency triage, instant GP lobby, scheduled therapy calendars, bio-data allergy vault, 3G video/chat rooms, photo uploads, PDF e-prescriptions, and Paystack/USSD checkout.',
});

const PATIENT_PRODUCT_DIRECTORY = [
  {
    slug: 'emergency-triage',
    icon: ShieldAlert,
    tileBg: 'bg-[#ffede8] border-[#ff643b]/25 text-[#ff643b]',
    title: 'Emergency Triage Gate',
    desc: 'Mandatory 8-symptom safety check before payment with instant 112 / 767 ambulance routing.',
  },
  {
    slug: 'instant-and-scheduled-care',
    icon: Stethoscope,
    tileBg: 'bg-[#2B7AE9]/10 border-[#2B7AE9]/25 text-[#2B7AE9]',
    title: 'Instant GP Lobby',
    desc: 'Join the live "Talk to Doctor Now" queue with real-time wait times for everyday symptoms.',
  },
  {
    slug: 'instant-and-scheduled-care',
    icon: Calendar,
    tileBg: 'bg-[#EA2A50]/10 border-[#EA2A50]/25 text-[#EA2A50]',
    title: 'Therapy Calendar Slots',
    desc: 'Reserve protected 45-minute slots with Psychiatrists, Counsellors & Clinical Psychologists.',
  },
  {
    slug: 'medical-biodata-vault',
    icon: HeartPulse,
    tileBg: 'bg-[#4FD043]/10 border-[#4FD043]/25 text-[#4FD043]',
    title: 'Medical Bio-Data Vault',
    desc: 'Save blood group, genotype, chronic conditions, and severe allergies once for every visit.',
  },
  {
    slug: 'multi-modal-consultations',
    icon: Video,
    tileBg: 'bg-[#5E33E1]/10 border-[#5E33E1]/25 text-[#5E33E1]',
    title: '3G Video, Audio & Chat',
    desc: 'Browser-ready rooms that adapt seamlessly from HD video to voice or encrypted text chat.',
  },
  {
    slug: 'multi-modal-consultations',
    icon: Camera,
    tileBg: 'bg-[#09B973]/10 border-[#09B973]/25 text-[#09B973]',
    title: 'Clinical Photo Capture',
    desc: 'Upload clear skin rash photos or paper lab slips securely inside your live session.',
  },
  {
    slug: 'digital-prescriptions',
    icon: FileText,
    tileBg: 'bg-[#B8CB10]/10 border-[#B8CB10]/25 text-[#B8CB10]',
    title: 'PDF E-Prescriptions',
    desc: 'Download signed, MDCN-stamped prescriptions alongside structured SOAP care summaries.',
  },
  {
    slug: 'digital-prescriptions',
    icon: QrCode,
    tileBg: 'bg-[#006F45]/10 border-[#006F45]/25 text-[#006F45]',
    title: 'PAT-XXXX Counter Pass',
    desc: 'Fulfill medications, lab orders & referrals smoothly at accredited partner facilities.',
  },
  {
    slug: 'local-ngn-payments',
    icon: CreditCard,
    tileBg: 'bg-[#D85F03]/10 border-[#D85F03]/25 text-[#D85F03]',
    title: 'Paystack & USSD Checkout',
    desc: 'Pay in Naira via Card, Transfer, or USSD with automatic 50% 14-day follow-up savings.',
  },
];

export default function PatientProductsPage() {
  return (
    <MarketingPageShell activeSurface="marketing">
      {/* 1. Soft Top Gradient Hero + Populated Patient Dashboard Preview */}
      <section className="w-full bg-white pt-24 sm:pt-40 pb-16 sm:pb-20 px-4 md:px-8">
        <div className="max-w-7xl flex flex-col items-center mx-auto space-y-12 sm:space-y-16">
          <div className="max-w-4xl mx-auto text-center space-y-5">
            {/* <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1.5 rounded-full border border-[#b1dbb8]">
              MANGA PATIENT PRODUCTS
            </span> */}
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[58px] text-[#080331] font-normal leading-[1.05] tracking-[-0.03em]">
              Built-in clinical tools for <br/> <span className="text-[#747679]">calm, safe care from any browser.</span>
            </h1>
            <p className="text-base sm:text-lg text-[#5a5c63] max-w-2xl mx-auto leading-relaxed">
              Everything you need from pre-payment emergency screening and low-data consultation rooms to your portable allergy vault and pharmacy-verifiable prescriptions works seamlessly inside one workspace.
            </p>
          </div>
          
          <div className="max-w-max p-2.5 rounded-2xl bg-[#747679]/10">
            <PatientDashboardPreviewMockup />
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto pt-12 sm:pt-20 px-4 md:px-8 xl:px-0 pb-24 space-y-20 sm:space-y-28">
        {/* 2. Doxy.me-Style Products Listing Directory */}
        <section aria-labelledby="patient-products-heading" className="space-y-10 sm:space-y-12">
          <div className="flex flex-col md:flex-row md:justify-between md:items-end space-y-3 gap-8">
            {/* <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#4865ff] block">
              CORE PATIENT PRODUCTS
            </span> */}
            <h2
              id="patient-products-heading"
              className="font-serif text-3xl m-0 sm:text-4xl lg:text-[44px] text-[#080331] font-normal leading-[1.08] tracking-[-0.03em]"
            >
              Explore every tool built into your patient portal
            </h2>
            <p className="text-sm sm:text-base text-[#5a5c63] leading-relaxed max-w-2xl">
              Select any product module to see how it operates step by step and safeguards your visits, records, and local prescription fulfillment.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7">
            {PATIENT_PRODUCT_DIRECTORY.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.title}
                  href={`/features/${item.slug}`}
                  className="group bg-white rounded-xl p-4 sm:p-5 border border-[#efeeeb] hover:border-[#0a3922]/30 shadow-[0_6px_20px_rgba(75,68,57,0.05)] hover:shadow-[0_14px_32px_rgba(75,68,57,0.10)] hover:-translate-y-0.5 transition-all duration-300 flex items-start gap-4"
                >
                  <div
                    className={`w-16 h-16 rounded-lg shrink-0 flex items-center justify-center border transition-transform duration-300 group-hover:scale-105 ${item.tileBg}`}
                  >
                    <Icon className="w-7 h-7" />
                  </div>

                  <div className="flex-1 min-w-0 space-y-1 pt-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-sans text-[17px] font-semibold tracking-[-0.02em] text-[#080331] group-hover:text-[#0a3922] transition-colors leading-snug">
                        {item.title}
                      </h3>
                      <ArrowUpRight className="w-4 h-4 text-[#747679] opacity-60 group-hover:opacity-100 group-hover:text-[#ff643b] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                    </div>
                    <p className="text-[13.5px] text-[#5e5e5e] leading-[1.45]">
                      {item.desc}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 3. Asymmetric Editorial Product Deep-Dive Spread */}
        <section className="hidden grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Portable Medical Bio-Data & Allergy Vault */}
          <div className="lg:col-span-7 bg-[#ffffff] rounded-2xl p-7 sm:p-10 border border-[#222326]/15 flex flex-col justify-between gap-3">
            <div className="space-y-3 max-w-xl">
              {/* <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#0f3e17] bg-white/85 px-3 py-1 rounded-full inline-block">
                Portable Health Profile
              </span> */}
              <h2 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal leading-[1.1] tracking-[-0.025em]">
                Enter your bio-data once, every doctor starts prepared.
              </h2>
              <p className="text-sm text-[#747679] leading-relaxed">
                Blood group, genotype, chronic conditions, active medications, and severe allergies are surfaced inside the clinician’s consultation sidebar automatically, protected by explicit NDPA / NDPR consent.
              </p>
            </div>

            <div className="bg-white rounded-xl p-5 border border-[#222326]/10 shadow-[0_10px_24px_rgba(10,57,34,0.06)] space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-neutral-100">
                <strong className="font-serif text-lg text-[#080331] font-normal">
                  Bio-Data Summary • PAT-48291
                </strong>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0f3e17] bg-[#e1f4df] px-2.5 py-0.5 rounded-full">
                  <Lock className="w-3 h-3" /> NDPR Consent Active
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-[#f8f3eb] rounded-xl p-2.5">
                  <span className="text-[10px] text-[#747679] block">Blood Group</span>
                  <strong className="text-[#080331]">O Positive</strong>
                </div>
                <div className="bg-[#f8f3eb] rounded-xl p-2.5">
                  <span className="text-[10px] text-[#747679] block">Genotype</span>
                  <strong className="text-[#080331]">AA</strong>
                </div>
                <div className="bg-[#f8f3eb] rounded-xl p-2.5">
                  <span className="text-[10px] text-[#747679] block">Medication</span>
                  <strong className="text-[#080331]">Salbutamol</strong>
                </div>
                <div className="bg-[#f8f3eb] rounded-xl p-2.5">
                  <span className="text-[10px] text-[#747679] block">Languages</span>
                  <strong className="text-[#080331]">EN / YO</strong>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#ffede8] border border-[#ff643b]/35 flex items-center gap-2.5 text-[#080331]">
                <AlertTriangle className="w-4 h-4 text-[#ff643b] shrink-0" />
                <span>
                  <strong>Penicillin — Severe / Anaphylaxis</strong> automatically pinned for prescribing clinicians.
                </span>
              </div>
            </div>
          </div>

          {/* Right: In-Session Rash Photo & Signed Prescription Handoff */}
          <div className="lg:col-span-5 bg-[#080331] text-white rounded-2xl p-7 sm:p-10 flex flex-col justify-between gap-7">
            <div className="space-y-3">
              {/* <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#b6ced5] bg-white/10 px-3 py-1 rounded-full inline-block">
                From Photo to Pharmacy
              </span> */}
              <h2 className="font-serif text-3xl text-white font-normal leading-[1.12] tracking-[-0.025em]">
                Share clinical photos &amp; walk out with a verified Rx.
              </h2>
              <p className="text-sm text-[#d2d7e5] leading-relaxed">
                Attach rashes or paper lab slips right inside chat, then present your signed <code className="font-mono text-xs bg-white/10 px-1.5 py-0.5 rounded">PAT-XXXX</code> ID at any accredited pharmacy or lab.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-white/10 border border-white/15 rounded-2xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] text-[#b6ced5]">
                  <span className="inline-flex items-center gap-1.5 font-mono text-white">
                    <Camera className="w-3.5 h-3.5 text-[#31ce01]" /> skin-rash-photo.jpg
                  </span>
                  <span>Encrypted Attachment</span>
                </div>
                <p className="text-[#dce1f0]">
                  Reviewed inline by Dr. Chidi Sani (MDCN-78320) during your session.
                </p>
              </div>
              <div className="bg-white text-[#080331] rounded-2xl p-4 flex items-center justify-between gap-3">
                <div>
                  <strong className="block font-mono text-xs">PAT-48291 • RX-99041</strong>
                  <span className="text-[11px] text-[#0f3e17] inline-flex items-center gap-1 mt-0.5 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#31ce01]" /> Ready for pharmacy lookup
                  </span>
                </div>
                {/* <PortalLink
                  portal="partner"
                  path="/"
                  className="text-[11px] font-semibold text-[#4865ff] hover:underline shrink-0"
                >
                  Partner flow →
                </PortalLink> */}
              </div>
            </div>
          </div>
        </section>

        {/* 4. Browser + Mobile Continuity Card (Canopy Green) */}
        <div className="bg-[#0a3922] text-white rounded-3xl p-10 md:p-18 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-6 max-w-xl">
            {/* <span className="font-sans text-xs text-[#cfe7d3] font-medium">
              MOBILE APP • iOS & ANDROID
            </span> */}
            <h2 className="font-serif text-3xl sm:text-4xl text-white font-normal">
              Get the Manga Healthcare App
            </h2>
            <p className="text-xs sm:text-lg text-[#cfe7d3] leading-relaxed">
              Consult licensed doctors via video, audio, or chat on iOS and Android. Faster consultations & instant prescription alerts
            </p>
            <div className="md:hidden pt-2 flex flex-wrap gap-3">
              <TrackedLink
                href="/auth?flow=signup&intent=instant"
                eventName="begin_onboarding"
                eventProps={{ surface: 'marketing', placement: 'features_bottom' }}
                className="bg-[#ff643b] text-white px-6 py-3.5 rounded-full text-xs font-semibold tracking-wider inline-flex items-center gap-1.5 hover:brightness-110 transition"
              >
                Download app on Play Store
              </TrackedLink>
              <PortalLink
                portal="legal"
                path="/ndpr-privacy"
                className="border border-white/25 px-5 py-3.5 rounded-full text-xs font-medium text-[#e1f4df] hover:bg-white/10"
              >
                <span className="inline-flex items-center gap-1.5">
                  Get on the App Store
                </span>
              </PortalLink>
            </div>
          </div>
          <div className="hidden md:block bg-white text-[#080331] p-5 rounded-3xl text-center space-y-2 shrink-0 self-start md:self-auto">
            <QrCode className="w-40 h-40 mx-auto text-[#0a3922]" />
            <span className="text-[11px] font-mono font-bold block">scan to download mobile app</span>
          </div>
        </div>
      </div>
    </MarketingPageShell>
  );
}
