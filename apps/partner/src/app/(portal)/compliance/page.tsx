import React from 'react';
import type { Metadata } from 'next';
import {
  ArrowRight,
  Building2,
  EyeOff,
  FileCheck2,
  Lock,
  Scale,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  buildFaqPageJsonLd,
  buildMarketingMetadata,
} from '@manga/portal-core/lib/seo';
import { JsonLdSchema } from '@manga/portal-core/components/marketing/JsonLdSchema';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';
import { InteractiveFAQAccordion } from '@manga/portal-core/components/marketing/InteractiveFAQAccordion';

export const metadata: Metadata = buildMarketingMetadata({
  surface: 'partner',
  path: '/compliance',
  title: 'NDPR Data Protection, PCN/MLSCN Vetting & Audit Compliance',
  description:
    'How Manga Healthcare enforces NDPA/NDPR data minimization, facility-tier order scoping, PCN & MLSCN verification, and immutable audit_log security for Nigerian partner facilities.',
  keywords: [
    'NDPA healthcare compliance Nigeria',
    'NDPR audit log telemedicine',
    'PCN MLSCN pharmacy verification',
  ],
});

const COMPLIANCE_FAQS = [
  {
    question: 'Why are therapy and mental health notes never displayed in Partner Portal lookups?',
    answer:
      'Psychiatry, Counselling, and Clinical Psychology session notes carry elevated confidentiality risk. Even Referral Hospitals receive structured somatic/referral handoff context rather than private therapy transcripts.',
  },
  {
    question: 'How long are partner lookup audit logs retained?',
    answer:
      'All Patient ID verification queries and fulfillment state updates are recorded in an immutable audit_log stream in accordance with NDPA/NDPR healthcare record-keeping standards.',
  },
  {
    question: 'Can an unverified or suspended partner facility run Patient ID queries?',
    answer:
      'No. Unverified accounts (PENDING) and suspended facilities are blocked at the API level from verifying Patient IDs or fetching prescription/diagnostic orders.',
  },
];

export default function PartnerCompliancePage() {
  return (
    <div className="pt-28 sm:pt-32 pb-24 space-y-20">
      <JsonLdSchema data={buildFaqPageJsonLd(COMPLIANCE_FAQS)} />

      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0">
        <div className="rounded-[32px] bg-[#0a3922] text-white p-8 sm:p-12 lg:p-14 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 text-[#e1f4df] text-[11px] font-semibold tracking-[0.12em] uppercase">
            <Scale className="w-3.5 h-3.5" />
            Nigerian Clinical &amp; Data Governance
          </div>
          <h1 className="font-serif font-normal text-4xl sm:text-5xl lg:text-[54px] leading-[1.06] tracking-[-0.03em] max-w-3xl">
            NDPA-first patient privacy, paired with strict PCN, MLSCN &amp; HEFAMAA vetting.
          </h1>
          <p className="text-sm sm:text-base text-[#e1f4df]/90 max-w-2xl leading-relaxed">
            Partner access on Manga Healthcare is built around Nigerian regulatory accountability: verified premises credentials, role-scoped data retrieval, encryption in transit and at rest, and immutable audit logging.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <TrackedLink
              href="/onboarding"
              eventName="cta_click"
              eventProps={{ surface: 'partner', destination: 'onboarding' }}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#4865ff] text-white text-xs sm:text-sm font-semibold hover:bg-[#3552eb] transition"
            >
              Review Accreditation Requirements
              <ArrowRight className="w-4 h-4" />
            </TrackedLink>
            <TrackedLink
              portal="legal"
              currentSurface="partner"
              eventName="cross_portal_nav"
              eventProps={{ from: 'partner_compliance', to: 'legal' }}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-white/25 text-white text-xs sm:text-sm font-semibold hover:bg-white/10 transition"
            >
              Open Legal &amp; Policy Hub
            </TrackedLink>
          </div>
        </div>
      </section>

      {/* Immutable audit_log Ledger Mini-UI */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 space-y-6">
        <div className="max-w-2xl space-y-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4865ff]">
            AUDITABILITY IN PRACTICE
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal">
            Immutable <span className="font-mono text-2xl sm:text-3xl">audit_log</span> ledger protecting both patient &amp; facility
          </h2>
        </div>

        <div className="bg-white rounded-[28px] border border-[#efeeeb] shadow-[0_12px_28px_rgba(75,68,57,0.06)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#f8f3eb] text-[#5a5c63] text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="p-4 font-semibold">Timestamp (WAT)</th>
                  <th className="p-4 font-semibold">Facility ID</th>
                  <th className="p-4 font-semibold">Patient ID</th>
                  <th className="p-4 font-semibold">Data Scope</th>
                  <th className="p-4 font-semibold">Prescriber Folio</th>
                  <th className="p-4 font-semibold">Therapy Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efeeeb] font-mono text-[11px] sm:text-xs text-[#080331]">
                <tr>
                  <td className="p-4 text-[#5a5c63]">2026-12-23 09:14:22</td>
                  <td className="p-4 font-bold">PRT-2041</td>
                  <td className="p-4">PAT-48291</td>
                  <td className="p-4"><span className="bg-[#e1f4df] text-[#0f3e17] px-2.5 py-0.5 rounded-full font-sans font-semibold text-[11px]">E_PRESCRIPTION_ONLY</span></td>
                  <td className="p-4">MDCN-78320</td>
                  <td className="p-4 text-[#0f3e17] font-bold">SHIELDED</td>
                </tr>
                <tr>
                  <td className="p-4 text-[#5a5c63]">2026-12-23 10:02:09</td>
                  <td className="p-4 font-bold">PRT-3118</td>
                  <td className="p-4">PAT-51904</td>
                  <td className="p-4"><span className="bg-[#ebf0f8] text-[#4865ff] px-2.5 py-0.5 rounded-full font-sans font-semibold text-[11px]">LAB_REQUISITION_ONLY</span></td>
                  <td className="p-4">MDCN-64129</td>
                  <td className="p-4 text-[#0f3e17] font-bold">SHIELDED</td>
                </tr>
                <tr>
                  <td className="p-4 text-[#5a5c63]">2026-12-23 11:47:55</td>
                  <td className="p-4 font-bold">PRT-4007</td>
                  <td className="p-4">PAT-48291</td>
                  <td className="p-4"><span className="bg-[#ffede8] text-[#ff643b] px-2.5 py-0.5 rounded-full font-sans font-semibold text-[11px]">REFERRAL_CONTINUITY</span></td>
                  <td className="p-4">MDCN-78320</td>
                  <td className="p-4 text-[#0f3e17] font-bold">SHIELDED</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 grid md:grid-cols-3 gap-6">
        {[
          {
            icon: FileCheck2,
            title: 'Mandatory Credential Vetting',
            body: 'Before any Partner ID (PRT-XXXX) becomes active, Manga Compliance verifies CAC incorporation plus active PCN premises, MLSCN accreditation, or State MoH / HEFAMAA registration.',
          },
          {
            icon: EyeOff,
            title: 'Least-Privilege Order Scoping',
            body: 'Retail pharmacies see e-prescriptions only. Labs and radiology centers see diagnostic requisitions only. Only accredited Referral Hospitals receive full clinical handoff records—still excluding confidential therapy notes.',
          },
          {
            icon: Lock,
            title: 'Immutable NDPR audit_log',
            body: 'Every lookup logs Facility ID, Partner User, Patient ID, Timestamp, and Action State (verified, dispensed, uploaded) in compliance with Nigeria’s NDPA / NDPR.',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="bg-white rounded-[26px] p-7 border border-[#efeeeb] shadow-[0_10px_24px_rgba(75,68,57,0.06)] space-y-3"
            >
              <div className="w-11 h-11 rounded-2xl bg-[#e1f4df] text-[#0f3e17] flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="font-serif font-normal text-2xl text-[#080331]">{card.title}</h2>
              <p className="text-sm text-[#5a5c63] leading-relaxed">{card.body}</p>
            </div>
          );
        })}
      </section>

      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-[26px] p-7 border border-[#efeeeb] space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#0f3e17]">
            <Building2 className="w-4 h-4" />
            Regulatory Boards Referenced
          </div>
          <ul className="space-y-2.5 text-sm text-[#5a5c63]">
            <li className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
              <span><strong className="text-[#080331]">MDCN / CPCN / NACP:</strong> Verifying consulting physicians, psychiatrists, counsellors, and clinical psychologists issuing orders.</span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
              <span><strong className="text-[#080331]">PCN &amp; MLSCN:</strong> Governing retail community pharmacies and clinical diagnostic laboratories on the network.</span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
              <span><strong className="text-[#080331]">NDPA / NDPR:</strong> Enforcing consent-based access, data minimization, and encrypted medical data custody in Nigeria.</span>
            </li>
          </ul>
        </div>

        <div className="bg-[#ffede8] rounded-[26px] p-7 border border-[#ffc9ba] space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#b42307]">
            <ShieldAlert className="w-4 h-4" />
            Emergency Routing Boundary
          </div>
          <h2 className="font-serif font-normal text-2xl text-[#080331]">
            Telemedicine triage never replaces emergency dispatch.
          </h2>
          <p className="text-sm text-[#5a5c63] leading-relaxed">
            Patients reporting acute emergency red-flag symptoms are halted prior to booking and instructed to call <strong className="text-[#080331]">112</strong> or visit the nearest hospital emergency department. Partner hospitals receive structured routine or specialist referrals rather than unscreened emergency transfers.
          </p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 md:px-6">
        <InteractiveFAQAccordion
          eyebrow="GOVERNANCE & PRIVACY FAQ"
          title="Compliance questions answered"
          faqs={COMPLIANCE_FAQS}
        />
      </section>
    </div>
  );
}
