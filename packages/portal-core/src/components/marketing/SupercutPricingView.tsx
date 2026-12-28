'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarClock,
  Check,
  CreditCard,
  FileCheck2,
  Minus,
  ShieldCheck,
  Video,
} from 'lucide-react';
import { InteractiveFAQAccordion, type FAQItem } from './InteractiveFAQAccordion';

const PRICING_FAQS: FAQItem[] = [
  {
    question: 'Do I pay anything if the 8-point safety check detects an emergency?',
    answer:
      'No — ₦0 is charged. If your answers indicate severe chest pain, breathing difficulty, stroke symptoms, seizures, or uncontrolled bleeding, Manga Healthcare halts booking before Paystack opens and immediately displays Nigerian 112 and 767 ambulance dialers.',
  },
  {
    question: 'How does the 14-day Follow-Up add-on work?',
    answer:
      'The 14-day Follow-Up is an optional continuity add-on with its own follow-up fee — ₦5,000 for General GP consultations and ₦7,500 for Therapy sessions — rather than the full standard consultation fee. You can toggle it on when booking or add it later within 14 days of your initial visit to review test results or treatment progress.',
  },
  {
    question: 'Why are Therapy sessions strictly scheduled instead of instant?',
    answer:
      'Clinical psychologists, psychiatrists, and counsellors require protected 45-minute windows without queue interruptions so every conversation feels calm, unhurried, and confidential. Your notes are strictly shielded under NDPA/NDPR and never visible to pharmacies or diagnostic labs.',
  },
  {
    question: 'What payment methods are accepted on Manga Healthcare?',
    answer:
      'All consultations are billed cleanly in Nigerian Naira (₦) via Paystack and Flutterwave using local Debit Cards (Verve, Mastercard, Visa), instant Bank Transfer, or USSD — with no foreign-currency surcharges or recurring subscriptions.',
  },
  {
    question: 'What happens if my doctor misses a scheduled appointment?',
    answer:
      'Every scheduled consultation includes a +1 hour attendance grace window. If your clinician fails to join or does not reconnect during that window, Manga Healthcare automatically issues a 100% refund plus a 5% platform goodwill credit toward your next visit.',
  },
  {
    question: 'Are pharmacy medications and lab tests included in the consultation fee?',
    answer:
      'No. Consultation fees strictly cover your doctor or therapist session, SOAP documentation, and stamped PDF e-prescription or lab requisition. You pay partner pharmacies, diagnostic labs, or radiology centres directly when you present your PAT-XXXX code at the counter.',
  },
];

type CellValue = boolean | string;

interface MatrixRow {
  label: string;
  sublabel?: string;
  gp: CellValue;
  therapy: CellValue;
}

interface MatrixGroup {
  title: string;
  icon: 'safety' | 'room' | 'records' | 'payment';
  rows: MatrixRow[];
}

const COMPARISON_GROUPS: MatrixGroup[] = [
  {
    title: 'Safety & Pre-Payment Triage',
    icon: 'safety',
    rows: [
      {
        label: '8-point pre-payment emergency triage',
        sublabel: 'Halts red flags at ₦0 with 112 / 767 ambulance dialers',
        gp: true,
        therapy: true,
      },
      {
        label: 'Portable Medical Bio-Data & Allergy Vault',
        sublabel: 'Blood group, genotype, and severe allergies pre-loaded',
        gp: true,
        therapy: true,
      },
      {
        label: 'NDPA / NDPR consent & audit trail',
        gp: true,
        therapy: true,
      },
    ],
  },
  {
    title: 'Consultation Room & Bandwidth',
    icon: 'room',
    rows: [
      {
        label: '"Talk to Doctor Now" instant lobby',
        sublabel: 'Fastest connection to an on-call licensed clinician',
        gp: true,
        therapy: 'Scheduled only',
      },
      {
        label: 'Protected calendar consultation window',
        gp: '30 min',
        therapy: '45 min',
      },
      {
        label: 'Browser-based HD Video, Audio & Chat',
        sublabel: 'Zero app downloads; smooth low-bandwidth fallback',
        gp: true,
        therapy: true,
      },
      {
        label: 'In-session rash, wound & lab photo upload',
        gp: true,
        therapy: true,
      },
      {
        label: 'Spoken Nigerian language matching filter',
        gp: true,
        therapy: true,
      },
      {
        label: 'Automated 45-min & 5-min session reminders',
        gp: true,
        therapy: true,
      },
    ],
  },
  {
    title: 'Prescriptions, Records & Add-Ons',
    icon: 'records',
    rows: [
      {
        label: 'Structured SOAP clinical summary',
        gp: true,
        therapy: true,
      },
      {
        label: 'MDCN-stamped PDF E-Prescriptions',
        gp: true,
        therapy: 'Psychiatry (MDCN)',
      },
      {
        label: 'Confidential shielded mental health notes',
        sublabel: 'Strictly hidden from pharmacies & diagnostic labs',
        gp: false,
        therapy: true,
      },
      {
        label: 'PAT-XXXX pharmacy & diagnostic lab pass',
        gp: true,
        therapy: 'When prescribed',
      },
      {
        label: 'Optional 14-day Follow-Up Add-on',
        sublabel: 'Separate continuity session fee (not standard rate)',
        gp: '+₦5,000 add-on',
        therapy: '+₦7,500 add-on',
      },
    ],
  },
  {
    title: 'Payments & Attendance Protection',
    icon: 'payment',
    rows: [
      {
        label: 'Paystack & Flutterwave Naira checkout',
        sublabel: 'Card, Bank Transfer, and USSD — zero subscriptions',
        gp: true,
        therapy: true,
      },
      {
        label: 'Scheduled slot +1 hour grace window',
        gp: true,
        therapy: true,
      },
      {
        label: 'Clinician no-show refund guarantee',
        gp: '100% + 5% credit',
        therapy: '100% + 5% credit',
      },
    ],
  },
];

function formatNaira(amount: number) {
  return `₦${amount.toLocaleString('en-NG')}`;
}

function GroupIcon({ kind }: { kind: MatrixGroup['icon'] }) {
  const cls = 'w-4 h-4 text-[#0a3922] shrink-0';
  if (kind === 'safety') return <ShieldCheck className={cls} />;
  if (kind === 'room') return <Video className={cls} />;
  if (kind === 'records') return <FileCheck2 className={cls} />;
  return <CreditCard className={cls} />;
}

function MatrixCell({ value, emphasize = false }: { value: CellValue; emphasize?: boolean }) {
  if (value === true) {
    return (
      <span
        className={`inline-flex items-center justify-center w-6 h-6 rounded-full ${
          emphasize ? 'bg-[#0a3922] text-white' : 'bg-[#e1f4df] text-[#0f3e17]'
        }`}
        aria-label="Included"
      >
        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
      </span>
    );
  }
  if (value === false) {
    return (
      <span className="inline-flex items-center justify-center text-[#9ca3af]" aria-label="Not applicable">
        <Minus className="w-4 h-4" />
      </span>
    );
  }
  return (
    <span className="inline-block text-xs sm:text-[13px] font-medium text-[#080331] leading-snug">
      {value}
    </span>
  );
}

export function SupercutPricingView() {
  const [gpFollowUp, setGpFollowUp] = useState(false);
  const [therapyFollowUp, setTherapyFollowUp] = useState(false);

  const gpTotal = gpFollowUp ? 15000 : 10000;
  const therapyTotal = therapyFollowUp ? 22500 : 15000;

  return (
    <div className="w-full bg-[#f8f3eb]">
      {/* 1. Hero Text (Supercut architectural framed rail + two-tone heading) */}
      <section className="w-full bg-[#f7f5f2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-0 pt-32 sm:pt-48">
          <div className="max-w-4xl mx-auto space-y-8 text-center">
            {/* <span className="inline-flex items-center gap-2 rounded-full bg-[#e1f4df] border border-[#b1dbb8] px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17]">
              Pay-Per-Consultation • Nigerian Naira
            </span> */}
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] font-normal leading-[1.05] tracking-[-0.03em] text-[#080331]">
              Clear, upfront consultation fees{' '}
              <span className="text-[#747679]">that puts your safety before payment</span>
            </h1>
            {/* <p className="text-base sm:text-lg text-[#5a5c63] leading-relaxed max-w-2xl">
              No monthly subscriptions or hidden platform fees. Pay only for the consultation you need, with an optional 14-day follow-up add-on whenever you want continuity of care.
            </p> */}
          </div>
        </div>

        {/* 2. Separated Pricing Cards (General GP vs. Therapy, with Follow-Up Add-on Switch) */}
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-20 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Card 1: General GP */}
            <article className="rounded-2xl bg-white border border-[#e2dfd7] p-8 sm:p-10 shadow-[0_14px_34px_rgba(75,68,57,0.06)] flex flex-col justify-between gap-8">
              <div className="space-y-6">
                {/* Top row: Plan pill + Follow-Up Add-on Switch */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-5">
                  <span className="inline-flex items-center rounded-full bg-[#e1f4df] text-[#0f3e17] px-3.5 py-1 text-xs font-semibold tracking-wide">
                    GENERAL GP
                  </span>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={gpFollowUp}
                    onClick={() => setGpFollowUp((prev) => !prev)}
                    className="inline-flex items-center gap-2.5 text-xs font-medium text-[#080331] cursor-pointer group"
                  >
                    <span className="text-[#5a5c63] group-hover:text-[#080331] transition-colors">
                      Follow-Up add-on (+₦5,000)
                    </span>
                    <span
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
                        gpFollowUp ? 'bg-[#0a3922]' : 'bg-[#dedad2]'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform duration-200 ${
                          gpFollowUp ? 'translate-x-[18px]' : 'translate-x-[3px]'
                        }`}
                      />
                    </span>
                  </button>
                </div>

                {/* Price Block */}
                <div className="space-y-2">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="font-serif text-5xl sm:text-[56px] font-normal tracking-[-0.03em] text-[#080331] leading-none">
                      {formatNaira(gpTotal)}
                    </span>
                    <span className="text-sm text-[#747679]">
                      {gpFollowUp ? '/ consult + 14-day follow-up' : '/ consultation'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#5a5c63] leading-relaxed">
                    {gpFollowUp
                      ? 'Includes ₦10,000 standard GP consultation + ₦5,000 optional 14-day follow-up add-on with the same doctor.'
                      : 'Standard GP visit (₦10,000). Need continuity? Toggle on a 14-day follow-up add-on for a separate ₦5,000 fee.'}
                  </p>
                </div>

                {/* Features List */}
                <ul className="space-y-3 text-sm text-[#222326] pt-1">
                  {[
                    '“Talk to Doctor Now” instant lobby or scheduled 30-min GP slot',
                    'Mandatory 8-point emergency triage before payment',
                    'Low-bandwidth HD Video, Audio, or 3G Chat + rash/lab photos',
                    'Structured SOAP summary & MDCN-stamped PDF E-Prescription',
                    'Verifiable PAT-XXXX counter pass for pharmacies & labs',
                    'Optional 14-day Follow-Up add-on billed at ₦5,000',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <span className="mt-0.5 w-4 h-4 rounded-full bg-[#e1f4df] text-[#0f3e17] flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 stroke-[2.5]" />
                      </span>
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Bottom CTA */}
              <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-end gap-3">
                {/* <span className="text-xs text-[#747679]">
                  Paystack • Card, Transfer, USSD
                </span> */}
                <Link
                  href={
                    gpFollowUp
                      ? '/auth?flow=signup&intent=instant&specialty=general-practitioner&followup_addon=1'
                      : '/auth?flow=signup&intent=instant&specialty=general-practitioner'
                  }
                  className="bg-[#ff643b] text-white hover:brightness-110 rounded-full px-6 py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 transition shadow-xs"
                >
                  <span>Schedule a Consultation</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </article>

            {/* Card 2: Therapy & Behavioural Health */}
            <article className="rounded-2xl bg-[#fcfdff] border border-[#e2dfd7] p-8 sm:p-10 shadow-[0_18px_40px_rgba(10,57,34,0.08)] flex flex-col justify-between gap-8">
              <div className="space-y-6">
                {/* Top row: Plan pill + Follow-Up Add-on Switch */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4865ff]/20 text-[#4865ff] px-3.5 py-1 text-xs font-semibold tracking-wide">
                    {/* <CalendarClock className="w-3.5 h-3.5" /> */}
                    THERAPY
                  </span>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={therapyFollowUp}
                    onClick={() => setTherapyFollowUp((prev) => !prev)}
                    className="inline-flex items-center gap-2.5 text-xs font-medium text-[#080331] cursor-pointer group"
                  >
                    <span className="text-[#5a5c63] group-hover:text-[#080331] transition-colors">
                      Follow-Up add-on (+₦7,500)
                    </span>
                    <span
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
                        therapyFollowUp ? 'bg-[#0a3922]' : 'bg-[#dedad2]'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform duration-200 ${
                          therapyFollowUp ? 'translate-x-[18px]' : 'translate-x-[3px]'
                        }`}
                      />
                    </span>
                  </button>
                </div>

                {/* Price Block */}
                <div className="space-y-2">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="font-serif text-5xl sm:text-[56px] font-normal tracking-[-0.03em] text-[#080331] leading-none">
                      {formatNaira(therapyTotal)}
                    </span>
                    <span className="text-sm text-[#747679]">
                      {therapyFollowUp ? '/ session + 14-day follow-up' : '/ session'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#5a5c63] leading-relaxed">
                    {therapyFollowUp
                      ? 'Includes ₦15,000 scheduled therapy session + ₦7,500 optional 14-day follow-up add-on for care continuity.'
                      : 'Protected therapy session up to 45-minute, with optional follow-up session billed at separate ₦7,500 fee.'}
                  </p>
                </div>

                {/* Features List */}
                <ul className="space-y-3 text-sm text-[#222326] pt-1">
                  {[
                    'Protected 45-min scheduled slots with Psychiatrists, Psychologists & Counsellors',
                    'Spoken Nigerian language & specialty filter before booking',
                    'Automated 45-minute & 5-minute pre-session reminders',
                    'Strictly shielded NDPR therapy notes (hidden from pharmacies & labs)',
                    'MDCN-stamped psychiatric PDF prescriptions when indicated',
                    'Optional 14-day Follow-Up add-on billed at ₦7,500',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <span className="mt-0.5 w-4 h-4 rounded-full bg-[#0a3922] text-white flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 stroke-[2.5]" />
                      </span>
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Bottom CTA */}
              <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-end gap-3">
                {/* <span className="text-xs text-[#747679]">
                  Scheduled only • Confidential
                </span> */}
                <Link
                  href={
                    therapyFollowUp
                      ? '/auth?flow=signup&intent=schedule&specialty=clinical-psychologist&followup_addon=1'
                      : '/auth?flow=signup&intent=schedule&specialty=clinical-psychologist'
                  }
                  className="bg-[#080331]/5 text-[#080331] hover:bg-white border border-[#080331]/20 rounded-full px-6 py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 transition shadow-xs"
                >
                  <span>Book Therapy Session</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 3. What You Get Comparison Matrix (Supercut "Everything you need..." layout) */}
      <section className="w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-0 py-16 sm:py-20 space-y-12">
          <div className="max-w-4xl space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0f3e17] block">
              What you get
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[44px] font-normal leading-[1.08] tracking-[-0.025em] text-[#080331]">
              Everything you need{' '}
              <span className="text-[#747679]">for safe, verifiable care from any browser.</span>
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] table-fixed text-left border-collapse bg-white">
              <thead className="z-20 bg-white/95 backdrop-blur-sm">
                <tr>
                  <th scope="col" className="w-[50%] py-4 px-4 text-xs font-semibold uppercase tracking-[0.08em] text-[#747679]">
                    Included with your visit
                  </th>
                  <th scope="col" className="w-[25%] py-4 px-3 text-center">
                    <span className="block text-sm font-semibold text-[#080331]">General GP</span>
                    <span className="block text-xs text-[#747679] font-normal mt-0.5">₦10,000 / visit</span>
                  </th>
                  <th scope="col" className="w-[25%] py-4 px-3 text-center">
                    <span className="block text-sm font-semibold text-[#080331]">Therapy</span>
                    <span className="block text-xs text-[#747679] font-normal mt-0.5">₦15,000 / session</span>
                  </th>
                </tr>
              </thead>

              <tbody>
                {COMPARISON_GROUPS.map((group) => (
                  <React.Fragment key={group.title}>
                    <tr className="bg-[#f8f3eb]/85 border-y border-[#e6e3dc]">
                      <td colSpan={3} className="py-3.5 px-3 sm:px-4">
                        <div className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#080331]">
                          <GroupIcon kind={group.icon} />
                          <span>{group.title}</span>
                        </div>
                      </td>
                    </tr>
                    {group.rows.map((row) => (
                      <tr
                        key={row.label}
                        className="border-b border-[#efeeeb] hover:bg-[#fbfaf7] transition-colors"
                      >
                        <th scope="row" className="py-4 pr-4 pl-3 sm:pl-4 font-normal text-left">
                          <span className="block text-sm font-medium text-[#080331] leading-snug">
                            {row.label}
                          </span>
                          {row.sublabel && (
                            <span className="block text-xs text-[#747679] mt-0.5 leading-snug">
                              {row.sublabel}
                            </span>
                          )}
                        </th>
                        <td className="py-4 px-3 text-center align-middle">
                          <MatrixCell value={row.gp} />
                        </td>
                        <td className="py-4 px-3 text-center align-middle">
                          <MatrixCell value={row.therapy} emphasize />
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 4. FAQs (Automatically includes "Still have questions?" -> "Visit our Help Centre") */}
      <section className="max-w-5xl mx-auto px-4 md:px-6 py-16 sm:py-24">
        <InteractiveFAQAccordion
          title="Frequently Asked Questions"
          subtitle="Straightforward answers on consultation fees, follow-up add-ons, emergency safety halts, and refund protection."
          faqs={PRICING_FAQS}
        />
      </section>
    </div>
  );
}
