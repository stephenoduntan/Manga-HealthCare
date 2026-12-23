'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  FileCheck2,
  FlaskConical,
  Hospital,
  Lock,
  Pill,
  Scan,
  ShieldCheck,
} from 'lucide-react';
import { TrackedLink } from './TrackedLink';
import { TrustAnchorBar } from './TrustAnchorBar';
import { InteractiveFAQAccordion } from './InteractiveFAQAccordion';

const FACILITY_TYPES = [
  {
    id: 'PHARMACY',
    label: 'Retail / Community Pharmacy',
    icon: Pill,
    badge: 'PCN Premises & Practice License',
    accentBg: 'bg-[#e1f4df]',
    accentText: 'text-[#0f3e17]',
    dataScope: 'Scoped Prescription View Only (E-Rx)',
    docsRequired: [
      'CAC Certificate of Incorporation / Business Name',
      'PCN Premises Registration License (current year)',
      'Superintendent Pharmacist Annual Practice License',
      'Verified physical dispensary address & State/LGA',
    ],
    workflowSummary:
      'Enter Patient ID (PAT-XXXX) at the counter to view active digital e-prescriptions, verify prescribing clinician MDCN credentials, dispense medication, and mark the order fulfilled.',
  },
  {
    id: 'DIAGNOSTIC_LAB',
    label: 'Diagnostic Laboratory',
    icon: FlaskConical,
    badge: 'MLSCN Facility Accreditation',
    accentBg: 'bg-[#ebf0f8]',
    accentText: 'text-[#4865ff]',
    dataScope: 'Scoped Laboratory Requisition View Only',
    docsRequired: [
      'CAC Registration & Facility Tax/Legal Identification',
      'MLSCN Laboratory Accreditation Certificate',
      'Lead Medical Laboratory Scientist Current Practice License',
      'Facility operating hours & sample collection schedule',
    ],
    workflowSummary:
      'Retrieve pending physician laboratory requisitions by Patient ID, verify specimen codes, and upload completed lab report PDFs directly back to the patient & ordering doctor.',
  },
  {
    id: 'RADIOLOGY',
    label: 'Radiology / Diagnostic Center',
    icon: Scan,
    badge: 'RRBN / State Imaging Clearance',
    accentBg: 'bg-[#b6ced5]/40',
    accentText: 'text-[#080331]',
    dataScope: 'Scoped Diagnostic & Imaging Request View Only',
    docsRequired: [
      'CAC Registration & Diagnostic Center Operating Permit',
      'Radiographers Registration Board / State MoH Facility Clearance',
      'Consultant Radiologist / Superintendent Credential',
      'Modality availability & operating window configuration',
    ],
    workflowSummary:
      'Access radiology and diagnostic scan orders scoped strictly to imaging requisitions, then upload signed diagnostic findings cleanly through the browser portal.',
  },
  {
    id: 'REFERRAL_HOSPITAL',
    label: 'Referral Hospital / Clinic',
    icon: Hospital,
    badge: 'State MoH / HEFAMAA Registration',
    accentBg: 'bg-[#ffede8]',
    accentText: 'text-[#ff643b]',
    dataScope: 'Full Clinical Referral Context & Continuity Summary',
    docsRequired: [
      'CAC Certificate & State Ministry of Health / HEFAMAA Registration',
      'Medical Director Active MDCN Practicing License',
      'Emergency / Specialist Department Contact Line',
      'Outpatient / Referral intake hours & State configuration',
    ],
    workflowSummary:
      'The only partner tier authorized to view full referral continuity summaries (excluding confidential therapy notes) so specialist and in-person clinics never lose clinical context.',
  },
];

const ONBOARDING_STEPS = [
  {
    step: '01',
    title: 'Email + OTP Verification & Facility Selection',
    desc: 'Register with your official facility email address and select one of the four clinical partner categories. Note: your facility type is locked after verification.',
  },
  {
    step: '02',
    title: '4-Section Guided Onboarding Setup',
    desc: 'Complete Facility Identity & State/City location, Accreditation & License Document Upload (PCN, MLSCN, HEFAMAA, CAC), Operating Hours, and Partner NDPR Consent.',
  },
  {
    step: '03',
    title: 'Admin Compliance Vetting',
    desc: 'Manga Healthcare compliance reviewers verify your uploaded regulatory credentials and activate your Partner ID (PRT-XXXX).',
  },
  {
    step: '04',
    title: 'Instant Zero-Hardware Patient ID Lookup',
    desc: 'Sign in from any browser, verify Patient ID (PAT-XXXX) at point of care, fulfill scoped orders, and maintain immutable NDPR audit logs automatically.',
  },
];

const PARTNER_ONBOARDING_FAQS = [
  {
    question: 'Does it cost anything to onboard or use the Partner Portal during Beta?',
    answer:
      'No. Partner onboarding, accreditation vetting, and Patient ID fulfillment lookups carry zero platform subscription fees during Beta. Patients pay your pharmacy, lab, or hospital directly at your counter or via your normal billing desk.',
  },
  {
    question: 'Can we start onboarding and upload missing accreditation files later?',
    answer:
      'Yes. Your Partner portal includes a dedicated 4-step setup wizard where drafts are saved progressively. However, submission for Admin vetting requires all mandatory documents, and Patient ID lookup stays locked until verification is approved.',
  },
  {
    question: 'Why do Pharmacies and Labs see different patient data from Referral Hospitals?',
    answer:
      'Under NDPA/NDPR data-minimization rules, Retail Pharmacies only view e-prescriptions, Diagnostic Labs and Radiology Centers only view test/scan requisitions, and only accredited Referral Hospitals/Clinics receive broader continuity referral records. Private mental health therapy notes remain hidden.',
  },
];

export function PartnerPublicOnboardingContent() {
  const [selectedId, setSelectedId] = useState<string>('PHARMACY');
  const activeFacility = FACILITY_TYPES.find((f) => f.id === selectedId) ?? FACILITY_TYPES[0];
  if (!activeFacility) return null;
  const ActiveIcon = activeFacility.icon;

  return (
    <div className="pt-28 sm:pt-32 space-y-14 sm:space-y-20 pb-20">
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0">
        <div className="rounded-[32px] bg-[#b1dbb8] p-8 sm:p-12 lg:p-14 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/85 text-[#0a3922] text-[11px] font-bold tracking-[0.14em] uppercase">
              <Building2 className="w-3.5 h-3.5" />
              Partner Accreditation &amp; Onboarding
            </div>
            <h1 className="font-serif font-normal text-3xl sm:text-5xl text-[#080331] leading-[1.08] tracking-tight">
              Accredit your pharmacy, lab, or hospital in four clear steps.
            </h1>
            <p className="text-sm sm:text-base text-[#0f3e17] max-w-2xl leading-relaxed">
              Every partner facility on Manga Healthcare is vetted against Nigerian regulatory standards (PCN, MLSCN, or State MoH / HEFAMAA) before Patient ID lookups are enabled—protecting patients, clinicians, and your practice.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <TrackedLink
                href="/auth?flow=signup"
                eventName="begin_onboarding"
                eventProps={{ surface: 'partner', source: 'onboarding_hero', facility: activeFacility.id }}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#0a3922] text-white text-sm font-semibold hover:bg-[#0f3e17] transition shadow-sm"
              >
                Start Facility Onboarding
                <ArrowRight className="w-4 h-4" />
              </TrackedLink>
              <TrackedLink
                href="/auth"
                eventName="cta_click"
                eventProps={{ surface: 'partner', action: 'partner_login' }}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-[#0a3922]/30 bg-white/75 text-[#080331] text-sm font-semibold hover:bg-white transition"
              >
                Resume Existing Application
              </TrackedLink>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white rounded-[28px] p-6 shadow-[0_14px_32px_rgba(75,68,57,0.10)] border border-white space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-[0.12em] text-[#4c4b5a]">
                  Accreditation Checklist
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#e1f4df] text-[#0f3e17] font-semibold text-[11px]">
                  Zero Beta Fees
                </span>
              </div>
              <div className="space-y-2.5 text-xs text-[#080331]">
                {[
                  'Select 1 of 4 verified facility tiers',
                  'Upload CAC + PCN / MLSCN / HEFAMAA docs',
                  'Configure State, LGA & operating schedule',
                  'Accept NDPR Partner Confidentiality Agreement',
                  'Receive Partner ID (PRT-XXXX) after vetting',
                ].map((line) => (
                  <div key={line} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <TrustAnchorBar role="partner" />

      {/* Interactive Facility Selector */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#4865ff]">
            FOUR SUPPORTED PARTNER CATEGORIES
          </p>
          <h2 className="font-serif font-normal text-3xl sm:text-4xl text-[#080331]">
            Inspect requirements &amp; data permissions by facility type
          </h2>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {FACILITY_TYPES.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeFacility.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition border ${
                  active
                    ? 'bg-[#0a3922] text-white border-[#0a3922] shadow-sm'
                    : 'bg-white text-[#080331] border-[#e4e1d8] hover:border-[#0a3922]/40'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="bg-white rounded-[28px] p-6 sm:p-10 border border-[#efeeeb] shadow-[0_12px_28px_rgba(75,68,57,0.06)] grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${activeFacility.accentBg} ${activeFacility.accentText}`}>
                <ActiveIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif font-normal text-2xl text-[#080331]">
                  {activeFacility.label}
                </h3>
                <p className="text-xs font-semibold text-[#4c4b5a]">{activeFacility.badge}</p>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#f8f3eb] text-[#080331] text-xs font-semibold">
              <Lock className="w-3.5 h-3.5 text-[#4865ff]" />
              {activeFacility.dataScope}
            </div>

            <p className="text-sm text-[#4c4b5a] leading-relaxed">
              {activeFacility.workflowSummary}
            </p>
          </div>

          <div className="lg:col-span-6 bg-[#f8f3eb] rounded-2xl p-6 space-y-3 border border-[#e7e1d5]">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#0f3e17]">
              <FileCheck2 className="w-4 h-4" />
              Required Upload Documents
            </div>
            <ul className="space-y-2.5 text-sm text-[#080331]">
              {activeFacility.docsRequired.map((doc) => (
                <li key={doc} className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
                  <span>{doc}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 4-Step Workflow */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#0f3e17]">
            FROM SIGNUP TO FIRST DISPENSE
          </p>
          <h2 className="font-serif font-normal text-3xl sm:text-4xl text-[#080331]">
            How partner verification works
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {ONBOARDING_STEPS.map((item) => (
            <div
              key={item.step}
              className="bg-white rounded-[24px] p-6 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.05)] space-y-3"
            >
              <span className="inline-block px-3 py-1 rounded-full bg-[#e1f4df] text-[#0f3e17] text-xs font-bold">
                Step {item.step}
              </span>
              <h3 className="font-serif font-normal text-xl text-[#080331] leading-snug">
                {item.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#4c4b5a] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <InteractiveFAQAccordion
          eyebrow="PARTNER ONBOARDING FAQ"
          title="Questions facilities ask before applying"
          subtitle="Clear accreditation rules for pharmacies, laboratories, radiology centers, and hospitals."
          faqs={PARTNER_ONBOARDING_FAQS}
        />
      </section>
    </div>
  );
}
