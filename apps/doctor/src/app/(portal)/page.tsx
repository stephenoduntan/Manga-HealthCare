import React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  PhoneCall,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { TrustAnchorBar } from '@manga/portal-core/components/marketing/TrustAnchorBar';
import { PortalCapabilitiesSummary } from '@manga/portal-core/components/marketing/PortalCapabilitiesSummary';
import { DoctorEhrLedgerMockup } from '@manga/portal-core/components/marketing/ProductScreenMockup';
import {
  InteractiveFAQAccordion,
  type FAQItem,
} from '@manga/portal-core/components/marketing/InteractiveFAQAccordion';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';
import { JsonLdSchema } from '@manga/portal-core/components/marketing/JsonLdSchema';
import { PortalLink } from '@manga/portal-core/components/ecosystem/PortalLink';
import {
  buildMarketingMetadata,
  buildMedicalOrganizationJsonLd,
} from '@manga/portal-core/lib/seo';

export const metadata = buildMarketingMetadata({
  surface: 'doctor',
  path: '/',
  title: 'Manga Healthcare for Doctors, Therapists & Locums',
  description:
    'Consult triage-cleared Nigerian patients on your own schedule or via peak locum shifts, chart cleanly with structured SOAP templates, issue PDF e-prescriptions, and earn biweekly payouts.',
});

const DOCTOR_HOME_FAQS: FAQItem[] = [
  {
    question: 'Which clinical professions and regulatory licenses are eligible?',
    answer:
      'We verify four clinical tracks: General Practitioners (MDCN), Psychiatrists (MDCN), Counsellors (CPCN / CASSON), and Clinical Psychologists (NACP / NPA). Verification is completed by Admin/Ops before your profile can accept live bookings or claim lobby patients.',
  },
  {
    question: 'How reliable are biweekly payouts and how is my fee calculated?',
    answer:
      'Consultation fees and platform commission splits are configured transparently at the platform level. Completed, SOAP-documented consultations accrue immediately in your ledger as ACCRUED and settle every 14 days (PAID_BIWEEKLY) to your NUBAN-verified Nigerian bank account.',
  },
  {
    question: 'What happens if a patient or doctor misses a scheduled appointment?',
    answer:
      'Every scheduled slot includes a 1-hour grace window beyond its scheduled end time. If a patient defaults while you attend for at least 10 minutes, you earn a +2% next-consultation commission bonus. Conversely, clinician defaults carry an 8% penalty, keeping attendance fair for everyone.',
  },
  {
    question: 'How does the Locum Practitioner & Locum ID (LOC-XXXX) track work?',
    answer:
      'Vetted locum doctors receive an Admin-issued LOC-XXXX credential for OTP login, enabling rapid surge coverage when the Talk-to-Doctor-Now instant lobby exceeds safe wait thresholds.',
  },
  {
    question: 'Am I expected to manage life-threatening emergencies remotely?',
    answer:
      'No. Every patient passes an 8-point emergency red-flag check prior to payment or queueing. Acute chest pressure, breathing distress, stroke signs, uncontrolled bleeding, seizures, severe allergic swelling, self-harm crisis, and pregnancy emergencies are diverted straight to 112 / 767 ambulance services.',
  },
];

export default function DoctorHomePage() {
  return (
    <div className="pt-28 sm:pt-32 pb-24 space-y-20 sm:space-y-24">
      <JsonLdSchema data={buildMedicalOrganizationJsonLd('doctor')} />

      {/* 1. Editorial Split Hero: Canopy Green #0a3922 & Warm Cream #f8f3eb */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0">
        <div className="rounded-[32px] overflow-hidden shadow-[0_20px_48px_rgba(75,68,57,0.10)] border border-[#0f3e17]/15 grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 bg-[#0a3922] text-white p-8 sm:p-12 lg:p-14 flex flex-col justify-between gap-8">
            <div className="space-y-6">
              <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#d2f2e3] bg-white/10 px-3.5 py-1.5 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5 text-[#31ce01]" />
                FOR DOCTORS, PSYCHIATRISTS, COUNSELLORS &amp; LOCUMS
              </span>
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[58px] text-white font-normal leading-[1.03] tracking-[-0.03em]">
                Practice clinical care on your schedule, backed by triage safety.
              </h1>
              <p className="text-[#d2f2e3] text-base sm:text-lg leading-relaxed max-w-xl">
                Consult pre-screened Nigerian patients via Video, Audio, or 3G Chat, chart structured SOAP notes with 1-click PDF e-prescriptions, and receive predictable 14-day NUBAN payouts.
              </p>
              <div className="pt-2 flex flex-wrap gap-3.5">
                <TrackedLink
                  href="/auth?mode=apply"
                  eventName="begin_onboarding"
                  eventProps={{ surface: 'doctor', placement: 'hero' }}
                  className="bg-[#4865ff] text-white px-7 py-4 rounded-full text-xs sm:text-sm font-semibold uppercase tracking-wider hover:brightness-110 transition shadow-[0_8px_22px_rgba(72,101,255,0.3)] inline-flex items-center gap-2"
                >
                  <span>Apply as a Clinician</span>
                  <ArrowRight className="w-4 h-4" />
                </TrackedLink>
                <TrackedLink
                  href="/requirements#locum-track"
                  eventName="cta_click"
                  eventProps={{ surface: 'doctor', action: 'locum_info', placement: 'hero' }}
                  className="border border-white/30 text-white px-6 py-4 rounded-full text-xs sm:text-sm font-semibold hover:bg-white/10 transition inline-flex items-center gap-2"
                >
                  <span>Explore Locum Practice</span>
                </TrackedLink>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#f8f3eb] p-7 sm:p-9 flex flex-col justify-between gap-4 border-t lg:border-t-0 lg:border-l border-[#e3ddd2]">
            <div className="bg-white rounded-2xl p-5 shadow-xs border border-[#efeeeb] space-y-3">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-semibold uppercase tracking-wider bg-[#e1f4df] text-[#0f3e17] px-2.5 py-0.5 rounded-full">
                  Pre-Consult Bio-Data
                </span>
                <span className="font-mono text-[#747679]">PAT-48291</span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#ffede8] border border-[#ff643b]/30 flex items-center gap-2 text-[11px] text-[#080331]">
                <AlertTriangle className="w-3.5 h-3.5 text-[#ff643b] shrink-0" />
                <span><strong>Severe Allergy:</strong> Penicillin (Anaphylaxis)</span>
              </div>
              <p className="text-xs text-[#5a5c63] leading-relaxed">
                Blood group (O+), genotype (AA), active medications, and rash photos load automatically before you prescribe.
              </p>
            </div>

            <div className="bg-[#ebf0f8] rounded-2xl p-5 border border-[#4865ff]/20 space-y-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#4865ff] inline-flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5" /> Biweekly Accrued Ledger
              </span>
              <div className="font-serif text-3xl text-[#080331] font-normal">
                ₦210,000 Accrued
              </div>
              <p className="text-xs text-[#0f3e17]">
                Automatic <span className="font-mono">ACCRUED → PAID_BIWEEKLY</span> NUBAN settlement
              </p>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-[#efeeeb] flex items-center justify-between gap-2 text-xs">
              <div>
                <strong className="text-[#080331] block">Already Verified?</strong>
                <span className="text-[#747679]">Sign in with Email, DOC-XXXX, or LOC-XXXX</span>
              </div>
              <Link href="/auth" className="text-[#4865ff] font-semibold hover:underline shrink-0">
                Sign In →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Pre-Registration Clinician Trust Strip & Tabbed Capabilities */}
      <div className="space-y-12">
        <TrustAnchorBar role="doctor" />
        <PortalCapabilitiesSummary portal="doctor" />
      </div>

      {/* 3. Practice Modes Split: Scheduled Clinic Hours vs. On-Demand / Locum Queue */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 space-y-8">
        <div className="max-w-2xl space-y-2.5">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            FLEXIBLE CLINICAL WORKFLOWS
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] text-[#080331] font-normal leading-[1.08] tracking-[-0.025em]">
            Scheduled clinic hours or on-demand locum queue shifts.
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <div className="bg-[#ebf0f8] rounded-[28px] p-8 sm:p-10 border border-[#4865ff]/20 flex flex-col justify-between gap-7">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Calendar className="w-6 h-6 text-[#4865ff]" />
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-white text-[#4865ff] px-3 py-1 rounded-full">
                  GP, Psychiatrist, Counsellor, Psychologist
                </span>
              </div>
              <h3 className="font-serif text-3xl text-[#080331] font-normal">
                Scheduled Clinic Hours
              </h3>
              <p className="text-sm text-[#222326]/85 leading-relaxed">
                Set daily Start/End availability, choose 25–30 min GP or mandatory 45 min therapy slots, block leave dates anytime, and pause new bookings in one click from your header bar.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-[#d9e2f2] space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2 text-center font-semibold text-[#080331]">
                <span className="bg-[#f8f3eb] py-2 rounded-xl">Mon 09–17</span>
                <span className="bg-[#4865ff] text-white py-2 rounded-xl">Wed 10–16</span>
                <span className="bg-[#f8f3eb] py-2 rounded-xl">Fri 09–14</span>
              </div>
              <Link
                href="/how-it-works"
                className="text-xs font-semibold text-[#4865ff] hover:underline inline-flex items-center gap-1"
              >
                See Schedule &amp; Consultation Flow <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="bg-[#b1dbb8] rounded-[28px] p-8 sm:p-10 border border-[#0f3e17]/15 flex flex-col justify-between gap-7">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <PhoneCall className="w-6 h-6 text-[#0a3922]" />
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-white text-[#0f3e17] px-3 py-1 rounded-full">
                  Standard GPs &amp; LOC-XXXX Roster
                </span>
              </div>
              <h3 className="font-serif text-3xl text-[#080331] font-normal">
                On-Demand / Locum Queue
              </h3>
              <p className="text-sm text-[#0f3e17] leading-relaxed">
                Claim triage-cleared patients directly from the live Instant Lobby during peak surges. Every case clears the 8-symptom emergency gate before entering your screen.
              </p>
            </div>

            <div className="bg-white/95 rounded-2xl p-4 border border-[#0f3e17]/10 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-[#0a3922]">LOC-4920 • OTP Ready</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0f3e17] bg-[#e1f4df] px-2.5 py-0.5 rounded-full">
                  <Clock className="w-3 h-3" /> 2 cleared waiting
                </span>
              </div>
              <Link
                href="/requirements#locum-track"
                className="text-xs font-semibold text-[#0a3922] hover:underline inline-flex items-center gap-1"
              >
                Explore Locum ID (LOC-XXXX) Track <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Clinical Craft & Split-Screen EHR Showcase */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4865ff] bg-[#ebf0f8] px-3 py-1 rounded-full">
              CLINICAL CRAFT &amp; EHR
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal leading-tight tracking-[-0.025em]">
              Structured SOAP documentation and 1-click PDF prescriptions.
            </h2>
          </div>
          <Link
            href="/earnings"
            className="text-xs sm:text-sm font-semibold text-[#4865ff] hover:underline shrink-0"
          >
            Calculate Biweekly Payouts →
          </Link>
        </div>

        <DoctorEhrLedgerMockup />
      </section>

      {/* 5. Biweekly Payouts & Pharmacy Continuity Bento */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-[#ebf0f8] rounded-[28px] p-8 sm:p-10 border border-[#4865ff]/20 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4865ff] inline-flex items-center gap-1.5">
              <Wallet className="w-4 h-4" /> Biweekly Settlement &amp; Attendance Fairness
            </span>
            <h2 className="font-serif text-3xl text-[#080331] font-normal leading-tight">
              Predictable 14-day payouts straight to your NUBAN account.
            </h2>
            <p className="text-sm text-[#222326]/85 leading-relaxed max-w-xl">
              Every completed, SOAP-documented visit accrues transparently with zero invoicing overhead. Patient no-shows after you wait 10+ minutes automatically award a <strong>+2% next-consultation bonus</strong>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 text-xs font-semibold text-[#080331]">
            <span className="bg-white px-3.5 py-2 rounded-full border border-[#d9e2f2] inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#0f3e17]" /> Paystack NUBAN Lookup
            </span>
            <span className="bg-white px-3.5 py-2 rounded-full border border-[#d9e2f2] inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#0f3e17]" /> +2% Wait Bonus Protection
            </span>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#e1f4df] rounded-[28px] p-8 sm:p-10 border border-[#b1dbb8] flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] inline-flex items-center gap-1.5">
              <Lock className="w-4 h-4" /> NDPR Confidentiality
            </span>
            <h3 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal leading-snug">
              Orders flow to pharmacies &amp; labs—therapy notes stay private.
            </h3>
            <p className="text-xs sm:text-sm text-[#0f3e17] leading-relaxed">
              Signed prescriptions verify seamlessly on{' '}
              <PortalLink portal="partner" path="/" className="underline font-semibold">
                partner.mangahealthcare.com
              </PortalLink>{' '}
              while private counseling records remain locked.
            </p>
          </div>
          <div>
            <Link
              href="/requirements"
              className="bg-[#0a3922] text-white px-6 py-3 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 hover:bg-[#0f3e17] transition"
            >
              <span>Review Credential Checklist</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 6. Clinician FAQ (closing CTA is fused with footer) */}
      <section className="max-w-5xl mx-auto px-4 md:px-6 w-full">
        <InteractiveFAQAccordion
          title="Clinician & Locum Questions Answered"
          subtitle="Details on licensing bodies, biweekly payout settlements, platform-set pricing, and emergency diversion boundaries."
          faqs={DOCTOR_HOME_FAQS}
        />
      </section>
    </div>
  );
}
