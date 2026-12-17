import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Calendar,
  FileText,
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
    <div className="max-w-6xl mx-auto px-4 md:px-6 pt-8 pb-16 space-y-14">
      <JsonLdSchema data={buildMedicalOrganizationJsonLd('doctor')} />

      {/* 1. Hero Split: Canopy Green #0a3922 & Warm Cream #f8f3eb / Slate Hush #b6ced5 */}
      <section className="rounded-[28px] overflow-hidden shadow-[0_16px_36px_rgba(75,68,57,0.1)] border border-[#0f3e17]/15 grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 bg-[#0a3922] text-white p-7 sm:p-10 md:p-11 flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#d2f2e3] bg-white/10 px-3.5 py-1.5 rounded-full">
              FOR DOCTORS, PSYCHIATRISTS, COUNSELLORS &amp; LOCUMS
            </span>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[60px] text-white font-normal leading-[1.04] tracking-[-0.03em]">
              Practice clinical care on your schedule, backed by triage safety.
            </h1>
            <p className="text-[#d2f2e3] text-base md:text-lg leading-relaxed max-w-xl">
              Consult pre-screened Nigerian patients via Video, Audio, or Chat, document with structured SOAP forms and 1-click PDF e-prescriptions, and get paid biweekly via NUBAN-verified bank transfer.
            </p>
            <div className="pt-2 flex flex-wrap gap-3 sm:gap-4">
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
                className="border border-white/35 text-white px-6 py-4 rounded-full text-xs sm:text-sm font-medium hover:bg-white/10 transition inline-flex items-center gap-2"
              >
                <span>Locum Practitioner Info</span>
              </TrackedLink>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#f8f3eb] p-7 sm:p-9 flex flex-col justify-between gap-4 border-l border-[#efeeeb]">
          <div className="bg-white rounded-2xl p-5 shadow-xs border border-[#efeeeb] space-y-2.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider bg-[#e1f4df] text-[#0f3e17] px-2.5 py-1 rounded-full inline-block">
              Pre-Consult Patient Bio-Data
            </span>
            <h2 className="font-serif text-xl text-[#080331] font-normal">
              Severe Allergies &amp; History Surfaced Immediately
            </h2>
            <p className="text-xs text-[#747679] leading-relaxed">
              View blood group, genotype, categorized Drug/Food allergies, active medications, and uploaded rash photos before prescribing.
            </p>
          </div>

          <div className="bg-[#ebf0f8] rounded-2xl p-5 border border-[#4865ff]/20 space-y-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#4865ff] inline-flex items-center gap-1">
              <Wallet className="w-3.5 h-3.5" /> Biweekly Accrued Ledger
            </span>
            <div className="font-serif text-3xl text-[#080331] font-normal">
              14-Day Settlement
            </div>
            <p className="text-xs text-[#0f3e17]">
              Platform-managed fees • Automatic ACCRUED → PAID_BIWEEKLY payout cycles
            </p>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-[#efeeeb] flex items-center justify-between text-xs">
            <div>
              <strong className="text-[#080331] block">Already Verified?</strong>
              <span className="text-[#747679]">Log in via Email, DOC-XXXX, or LOC-XXXX</span>
            </div>
            <Link href="/auth" className="text-[#4865ff] font-semibold hover:underline">
              Sign In →
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Pre-Registration Clinician Trust Strip & Core Feature Summary */}
      <TrustAnchorBar role="doctor" />

      <PortalCapabilitiesSummary portal="doctor" />

      {/* 3. Two Core Ways to Practice (+ Rapid Locum Dispatch) */}
      <section className="space-y-6">
        <div className="max-w-2xl space-y-2">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            FLEXIBLE CLINICAL WORKFLOWS
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal">
            Scheduled calendar blocks or on-demand locum queue shifts.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#ebf0f8] rounded-[28px] p-8 border border-[#4865ff]/20 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Calendar className="w-6 h-6 text-[#4865ff]" />
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-white text-[#4865ff] px-3 py-1 rounded-full">
                  GP, Psychiatrist, Counsellor, Psychologist
                </span>
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal">
                Scheduled Calendar Practice
              </h3>
              <p className="text-xs sm:text-sm text-[#222326] leading-relaxed">
                Configure your weekly Start/End hours per day, choose 25–30 min or 40–45 min slot durations, block off vacation dates or single hours anytime, and toggle &ldquo;Pause Consultation&rdquo; in one click.
              </p>
            </div>
            <Link
              href="/how-it-works"
              className="text-xs font-semibold uppercase text-[#4865ff] hover:underline"
            >
              See Schedule &amp; Consultation Flow →
            </Link>
          </div>

          <div className="bg-[#b1dbb8] rounded-[28px] p-8 border border-[#0f3e17]/20 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <PhoneCall className="w-6 h-6 text-[#0a3922]" />
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-white text-[#0f3e17] px-3 py-1 rounded-full">
                  Standard GPs &amp; LOC-XXXX Roster
                </span>
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal">
                Locum &amp; On-Demand Instant Queue
              </h3>
              <p className="text-xs sm:text-sm text-[#0f3e17] leading-relaxed">
                Claim triage-cleared patients directly from the live Instant Lobby during peak hours or surge alerts. Every patient has already passed the 8-symptom emergency check before reaching your screen.
              </p>
            </div>
            <Link
              href="/requirements#locum-track"
              className="text-xs font-semibold uppercase text-[#0a3922] hover:underline"
            >
              Explore Locum ID (LOC-XXXX) Track →
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Split-Screen SOAP EHR & Biweekly Payout Ledger Showcase */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1.5">
            <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4865ff] bg-[#ebf0f8] px-3 py-1 rounded-full">
              CLINICAL WORKSPACE &amp; PAYOUTS
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal">
              Chart structured SOAP notes and issue PDF prescriptions in seconds.
            </h2>
          </div>
          <Link
            href="/earnings"
            className="text-xs font-semibold text-[#4865ff] hover:underline shrink-0"
          >
            Calculate Biweekly Payouts →
          </Link>
        </div>

        <DoctorEhrLedgerMockup />
      </section>

      {/* 5. Pre-Screened Safety Guarantee */}
      <section className="bg-[#e1f4df] rounded-[28px] p-7 sm:p-9 border border-[#b1dbb8] flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4 max-w-2xl">
          <ShieldCheck className="w-7 h-7 text-[#0f3e17] shrink-0 mt-0.5" />
          <div>
            <h2 className="font-serif text-2xl text-[#080331] font-normal">
              Need-to-Know Clinical Safety &amp; Pharmacy Continuity
            </h2>
            <p className="text-xs sm:text-sm text-[#0f3e17] mt-1 leading-relaxed">
              Every stamped PDF E-Prescription and diagnostic lab order links seamlessly to the patient&apos;s PAT-XXXX ID for verification on{' '}
              <PortalLink portal="partner" path="/" className="underline font-semibold">
                partner.mangahealthcare.com
              </PortalLink>
              , while private mental health notes remain locked under NDPR.
            </p>
          </div>
        </div>
        <Link
          href="/requirements"
          className="bg-[#0a3922] text-white px-6 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider shrink-0 self-start md:self-auto"
        >
          Review Credential Checklist →
        </Link>
      </section>

      {/* 6. Clinician FAQ + Closing Application Banner */}
      <InteractiveFAQAccordion
        title="Clinician & Locum Questions Answered"
        subtitle="Details on licensing bodies, biweekly payout settlements, platform-set pricing, and emergency diversion boundaries."
        faqs={DOCTOR_HOME_FAQS}
      />

      <div className="bg-[#0a3922] text-white rounded-[32px] p-8 md:p-12 text-center space-y-5">
        <FileText className="w-8 h-8 text-[#31ce01] mx-auto" />
        <h2 className="font-serif text-3xl sm:text-4xl font-normal">
          Ready to join Manga Healthcare&apos;s verified clinician network?
        </h2>
        <p className="text-xs sm:text-sm text-[#cfe7d3] max-w-xl mx-auto">
          Start your multi-section onboarding anytime (License, Degrees, Weekly Schedule, NUBAN Bank Account &amp; Consent) and submit for Admin vetting when ready.
        </p>
        <div className="pt-1 flex flex-wrap justify-center gap-3">
          <TrackedLink
            href="/auth?mode=apply"
            eventName="begin_onboarding"
            eventProps={{ surface: 'doctor', placement: 'closing_cta' }}
            className="bg-[#4865ff] text-white px-8 py-4 rounded-full text-xs sm:text-sm font-semibold uppercase tracking-wider hover:brightness-110 transition inline-flex items-center gap-2"
          >
            <span>Apply with License</span>
            <ArrowRight className="w-4 h-4" />
          </TrackedLink>
          <PortalLink
            portal="legal"
            path="/clinician-compliance"
            className="border border-white/30 text-white px-7 py-4 rounded-full text-xs sm:text-sm font-medium hover:bg-white/10 transition"
          >
            Read Clinician Compliance Policy
          </PortalLink>
        </div>
      </div>
    </div>
  );
}
