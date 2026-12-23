import React from 'react';
import { PortalLink } from '@manga/portal-core/components/ecosystem/PortalLink';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata = buildMarketingMetadata({
  surface: 'doctor',
  path: '/contact',
  title: 'Clinician Desk & Verification Support — Manga Healthcare',
  description:
    'Contact Manga Healthcare Operations for MDCN verification, Locum ID (LOC-XXXX) issuance, and biweekly payout reconciliation.',
});

export default function DoctorContactPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 pt-32 sm:pt-36 pb-20 space-y-8">
      <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1 rounded-full">
        doctor.mangahealthcare.com/contact
      </span>
      <h1 className="font-serif text-4xl text-[#080331] font-normal">
        Clinician Verification &amp; Onboarding Support
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
        <div className="bg-white rounded-3xl p-6 border border-[#efeeeb] space-y-2">
          <strong className="text-sm text-[#080331] block">Verification &amp; Credential Desk</strong>
          <p className="text-[#747679]">Pending MDCN reviews and Locum ID (LOC-XXXX) issuance.</p>
          <PortalLink portal="help" path={'/doctors'} className="text-[#4865ff] font-semibold hover:underline block">
            Clinician Help Desk →
          </PortalLink>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-[#efeeeb] space-y-2">
          <strong className="text-sm text-[#080331] block">Payout &amp; Ledger Support</strong>
          <p className="text-[#747679]">Biweekly settlement inquiries and encounter fee reconciliation.</p>
          <PortalLink portal="help" path={'/contact'} className="text-[#4865ff] font-semibold hover:underline block">
            Open Payout Ticket →
          </PortalLink>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-[#efeeeb] space-y-2">
          <strong className="text-sm text-[#080331] block">Clinical Safety Feedback</strong>
          <p className="text-[#747679]">Report 8-symptom red-flag triage edge cases directly to the Clinical Lead.</p>
          <PortalLink portal="help" path={'/contact'} className="text-[#4865ff] font-semibold hover:underline block">
            Escalate to Clinical Lead →
          </PortalLink>
        </div>
      </div>
    </div>
  );
}
