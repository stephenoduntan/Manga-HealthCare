import React from 'react';
import type { Metadata } from 'next';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  FlaskConical,
  Hospital,
  Lock,
  Pill,
  Scan,
  ShieldCheck,
} from 'lucide-react';
import {
  buildFaqPageJsonLd,
  buildMarketingMetadata,
  buildMedicalOrganizationJsonLd,
} from '@manga/portal-core/lib/seo';
import { JsonLdSchema } from '@manga/portal-core/components/marketing/JsonLdSchema';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';
import { TrustAnchorBar } from '@manga/portal-core/components/marketing/TrustAnchorBar';
import { PortalCapabilitiesSummary } from '@manga/portal-core/components/marketing/PortalCapabilitiesSummary';
import { PartnerLookupMockup } from '@manga/portal-core/components/marketing/ProductScreenMockup';
import { InteractiveFAQAccordion } from '@manga/portal-core/components/marketing/InteractiveFAQAccordion';

export const metadata: Metadata = buildMarketingMetadata({
  surface: 'partner',
  path: '/',
  title: 'Manga Healthcare for Pharmacies, Labs, Radiology & Hospitals in Nigeria',
  description:
    'Verify digital prescriptions, diagnostic lab requisitions, imaging orders, and hospital referrals using a single Patient ID (PAT-XXXX). Zero hardware bloat, zero Beta subscription fees, full NDPR audit logging.',
  keywords: [
    'e-prescription pharmacy Nigeria',
    'diagnostic lab order verification',
    'Patient ID PAT-XXXX lookup',
    'PCN pharmacy partner Nigeria',
    'MLSCN laboratory integration',
  ],
});

const PARTNER_HOME_FAQS = [
  {
    question: 'Do we need special POS hardware or EHR software to join?',
    answer:
      'No. The Manga Healthcare Partner Portal runs in any modern desktop, tablet, or mobile browser. Staff enter one Patient ID (PAT-XXXX) to verify active prescriptions or requisitions without changing your inventory software.',
  },
  {
    question: 'How does Patient ID lookup protect patient privacy under NDPR?',
    answer:
      'Every lookup requires a verified partner facility account (PRT-XXXX), enforces facility-tier data scoping (pharmacies only see e-prescriptions; labs only see diagnostic requests; private therapy notes are hidden), and records an immutable NDPR audit_log timestamp.',
  },
  {
    question: 'How do patients pay for medications or laboratory tests fulfilled through the portal?',
    answer:
      'During Beta, patients pay your pharmacy, diagnostic lab, or clinic directly at the counter or through your existing payment methods. Manga Healthcare charges partner facilities zero subscription or per-lookup fees.',
  },
  {
    question: 'What prevents unauthorized lookup before our facility is vetted?',
    answer:
      'Unverified partner accounts cannot execute Patient ID verification or fetch clinical orders. Admin reviewers must verify your CAC and PCN, MLSCN, or State MoH/HEFAMAA credentials before lookup access unlocks.',
  },
];

const FACILITY_TIERS = [
  {
    icon: Pill,
    title: 'Retail / Community Pharmacy',
    reg: 'PCN Premises + Practice License',
    desc: 'View scoped digital e-prescriptions by Patient ID—eliminating unreadable handwriting errors—dispense medications, and confirm fulfillment.',
    tone: 'bg-[#e1f4df] text-[#0f3e17]',
  },
  {
    icon: FlaskConical,
    title: 'Diagnostic Laboratory',
    reg: 'MLSCN Accredited Facility',
    desc: 'Retrieve physician lab test requisitions cleanly, verify ordered panels, and upload completed lab PDF results back to patient & clinician.',
    tone: 'bg-[#ebf0f8] text-[#4865ff]',
  },
  {
    icon: Scan,
    title: 'Radiology / Diagnostic Center',
    reg: 'Imaging Board / State Clearance',
    desc: 'Access imaging and diagnostic scan orders scoped strictly to radiology requests and upload signed diagnostic findings in minutes.',
    tone: 'bg-[#b6ced5]/45 text-[#080331]',
  },
  {
    icon: Hospital,
    title: 'Referral Hospital / Clinic',
    reg: 'HEFAMAA / State MoH Facility',
    desc: 'The only partner tier granted full clinical referral summaries (excluding private therapy notes) for seamless in-person specialist handoffs.',
    tone: 'bg-[#ffede8] text-[#ff643b]',
  },
];

export default function PartnerPortalHomePage() {
  return (
    <div className="pt-28 sm:pt-32 pb-24 space-y-20 sm:space-y-24">
      <JsonLdSchema data={buildMedicalOrganizationJsonLd('partner')} />
      <JsonLdSchema data={buildFaqPageJsonLd(PARTNER_HOME_FAQS)} />

      {/* 1. Botanical Sage Mist Hero */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0">
        <div className="rounded-[32px] bg-[#b1dbb8] p-7 sm:p-12 lg:p-14 grid lg:grid-cols-12 gap-10 items-center shadow-[0_20px_48px_rgba(75,68,57,0.08)]">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/85 text-[#0a3922] text-[11px] font-semibold tracking-[0.12em] uppercase">
              <Building2 className="w-3.5 h-3.5" />
              Partner Fulfillment Portal
            </div>

            <h1 className="font-serif font-normal text-4xl sm:text-5xl lg:text-[56px] text-[#080331] leading-[1.04] tracking-[-0.03em]">
              Verify digital prescriptions &amp; lab orders with one Patient ID.
            </h1>

            <p className="text-base sm:text-lg text-[#0f3e17] leading-relaxed max-w-xl">
              Connect your pharmacy, diagnostic lab, radiology center, or referral hospital to MDCN-verified clinicians across Nigeria. Look up <span className="font-mono font-semibold bg-white/80 px-1.5 py-0.5 rounded">PAT-XXXX</span> in seconds—zero POS hardware changes and zero Beta software fees.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <TrackedLink
                href="/auth?flow=signup"
                eventName="begin_onboarding"
                eventProps={{ surface: 'partner', location: 'hero_primary' }}
                className="inline-flex items-center gap-2 px-7 py-4 rounded-full bg-[#0a3922] text-white text-xs sm:text-sm font-semibold uppercase tracking-wider hover:bg-[#0f3e17] transition shadow-sm"
              >
                Partner With Us
                <ArrowRight className="w-4 h-4" />
              </TrackedLink>
              <TrackedLink
                href="/auth"
                eventName="cta_click"
                eventProps={{ surface: 'partner', action: 'partner_portal_login' }}
                className="inline-flex items-center gap-2 px-6 py-4 rounded-full border border-[#0a3922]/25 bg-white/85 text-[#080331] text-xs sm:text-sm font-semibold hover:bg-white transition"
              >
                Partner Portal Login
              </TrackedLink>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-medium text-[#0a3922]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Zero illegible handwritten scripts
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Prescriber MDCN ID shown on every order
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <PartnerLookupMockup />
          </div>
        </div>
      </section>

      {/* 2. Pre-transaction Trust Bar & Tabbed Capabilities */}
      <div className="space-y-12">
        <TrustAnchorBar role="partner" />
        <PortalCapabilitiesSummary portal="partner" />
      </div>

      {/* 3. Four Partner Categories */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#4865ff]">
              SCOPED BY FACILITY LICENSE
            </p>
            <h2 className="font-serif font-normal text-3xl sm:text-4xl lg:text-[42px] text-[#080331] leading-[1.08] tracking-[-0.025em]">
              Built for every fulfillment point in Nigerian care
            </h2>
          </div>
          <TrackedLink
            href="/onboarding"
            eventName="cta_click"
            eventProps={{ surface: 'partner', destination: 'onboarding_guide' }}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#4865ff] hover:underline"
          >
            Inspect credential checklist
            <ArrowRight className="w-4 h-4" />
          </TrackedLink>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FACILITY_TIERS.map((tier) => {
            const Icon = tier.icon;
            return (
              <div
                key={tier.title}
                className="bg-white rounded-[24px] p-6 border border-[#efeeeb] shadow-[0_10px_24px_rgba(75,68,57,0.05)] flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${tier.tone}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-serif font-normal text-xl text-[#080331] leading-snug">
                    {tier.title}
                  </h3>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#5a5c63]">
                    {tier.reg}
                  </p>
                  <p className="text-xs sm:text-[13px] text-[#5a5c63] leading-relaxed">{tier.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Zero-Integration Lookup + Why Join Network & Audit Preview */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0">
        <div className="grid lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bg-white rounded-[28px] p-7 sm:p-10 border border-[#efeeeb] shadow-[0_12px_28px_rgba(75,68,57,0.05)] space-y-6">
            <div className="space-y-2">
              <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#0f3e17]">
                HOW FULFILLMENT WORKS AT THE COUNTER
              </p>
              <h2 className="font-serif font-normal text-3xl text-[#080331]">
                Three steps from Patient ID to verified fulfillment
              </h2>
            </div>

            <div className="space-y-3.5">
              {[
                {
                  num: '1',
                  title: 'Patient presents Patient ID (PAT-XXXX) or PDF printout',
                  body: 'No paper ambiguity. Every digital order originates from an authenticated consultation.',
                },
                {
                  num: '2',
                  title: 'Facility staff verifies order & prescriber MDCN license',
                  body: 'Pharmacies see standardized drug dosage/frequency; diagnostic labs see requested test panels; referral hospitals see structured clinical handoff notes.',
                },
                {
                  num: '3',
                  title: 'Dispense medication or upload diagnostic report PDF',
                  body: 'Mark prescriptions dispensed or upload completed lab/radiology reports so both patient and ordering clinician receive the result instantly.',
                },
              ].map((step) => (
                <div
                  key={step.num}
                  className="flex gap-4 p-4 rounded-2xl bg-[#f8f3eb] border border-[#e7e1d5]"
                >
                  <span className="w-8 h-8 rounded-full bg-[#0a3922] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {step.num}
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-[#080331]">{step.title}</h3>
                    <p className="text-xs text-[#5a5c63] leading-relaxed">{step.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-[28px] bg-[#0a3922] text-white p-7 sm:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-[#e1f4df] text-[11px] font-semibold tracking-[0.12em] uppercase">
                <ShieldCheck className="w-3.5 h-3.5" />
                Why Join the Network
              </div>
              <h2 className="font-serif font-normal text-3xl leading-tight">
                Legible clinical orders. Verifiable NDPR defense.
              </h2>
              <ul className="space-y-3 text-sm text-[#e1f4df]/90">
                <li className="flex items-start gap-2.5">
                  <FileText className="w-4 h-4 text-[#b1dbb8] shrink-0 mt-0.5" />
                  <span>Standardized digital prescriptions eliminate handwriting misreads at busy dispensary counters.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ClipboardCheck className="w-4 h-4 text-[#b1dbb8] shrink-0 mt-0.5" />
                  <span>Every prescription displays prescribing doctor name &amp; verified MDCN license number.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Lock className="w-4 h-4 text-[#b1dbb8] shrink-0 mt-0.5" />
                  <span>Immutable <code className="font-mono text-xs bg-white/10 px-1.5 py-0.5 rounded">audit_log</code> protection verifies authorized Patient ID access under Nigeria&apos;s NDPA.</span>
                </li>
              </ul>

              <div className="bg-white/10 border border-white/15 rounded-2xl p-3.5 font-mono text-[10px] space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#31ce01]">LOOKUP_VERIFIED</span>
                  <span>PRT-2041 → PAT-48291</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#b1dbb8]">THERAPY_NOTES</span>
                  <span>SHIELDED</span>
                </div>
              </div>
            </div>

            <TrackedLink
              href="/compliance"
              eventName="cta_click"
              eventProps={{ surface: 'partner', destination: 'compliance' }}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-white text-[#080331] text-xs sm:text-sm font-semibold hover:bg-[#e1f4df] transition w-fit"
            >
              Explore NDPR &amp; PCN/MLSCN Compliance
              <ArrowRight className="w-4 h-4" />
            </TrackedLink>
          </div>
        </div>
      </section>

      {/* 5. Cross-Portal Routing & FAQs */}
      <section className="max-w-5xl mx-auto px-4 md:px-6 space-y-10">
        <InteractiveFAQAccordion
          eyebrow="PARTNER FULFILLMENT FAQ"
          title="Answers for Pharmacy Superintendents & Lab Directors"
          subtitle="Clear security, payment, and regulatory standards for Nigerian partner facilities."
          faqs={PARTNER_HOME_FAQS}
        />

        <div className="rounded-2xl bg-[#ebf0f8] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#d9e2f2]">
          <div className="text-xs sm:text-sm text-[#080331]">
            <strong>Are you a patient or practicing doctor instead?</strong> Switch directly to the dedicated portal without re-searching.
          </div>
          <div className="flex flex-wrap gap-2">
            <TrackedLink
              portal="marketing"
              currentSurface="partner"
              eventName="cross_portal_nav"
              eventProps={{ from: 'partner', to: 'marketing' }}
              className="px-4 py-2 rounded-full bg-white text-[#080331] text-xs font-semibold border border-[#d1d9e8] hover:border-[#4865ff]"
            >
              Patient Care Site
            </TrackedLink>
            <TrackedLink
              portal="doctor"
              currentSurface="partner"
              eventName="cross_portal_nav"
              eventProps={{ from: 'partner', to: 'doctor' }}
              className="px-4 py-2 rounded-full bg-[#0a3922] text-white text-xs font-semibold hover:bg-[#0f3e17]"
            >
              Doctor Portal
            </TrackedLink>
          </div>
        </div>
      </section>
    </div>
  );
}
