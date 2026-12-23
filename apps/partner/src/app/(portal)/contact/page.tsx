import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';
import { PortalLink } from '@manga/portal-core/components/ecosystem/PortalLink';

export const metadata: Metadata = buildMarketingMetadata({
  surface: 'partner',
  path: '/contact',
  title: 'Partner Support & Facility Onboarding Desk',
  description:
    'Contact Manga Healthcare partner onboarding and technical support for Nigerian pharmacies, diagnostic labs, radiology centers, and referral hospitals.',
});

export default function PartnerContactPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 pt-32 sm:pt-36 pb-20 space-y-6">
      <h1 className="font-serif text-4xl text-[#080331] font-normal">
        Partner Desk &amp; Network Support
      </h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs sm:text-sm">
        <div className="bg-white rounded-3xl p-6 border border-[#efeeeb] space-y-2">
          <strong className="text-[#080331] block">Live Fulfillment Desk Support</strong>
          <p className="text-[#747679]">Immediate help if a staff member encounters an invalid Patient ID or needs prescriber clarification.</p>
          <PortalLink portal="help" path={'/partners'} className="text-[#4865ff] font-semibold hover:underline block">
            Open Partner Help Desk →
          </PortalLink>
        </div>
        <div className="bg-white rounded-3xl p-6 border border-[#efeeeb] space-y-2">
          <strong className="text-[#080331] block">New Facility Inquiries</strong>
          <p className="text-[#747679]">Chain pharmacy and multi-branch laboratory partnerships.</p>
          <Link href={'/getting-started'} className="text-[#4865ff] font-semibold hover:underline block">
            Submit Onboarding Request →
          </Link>
        </div>
      </div>
    </div>
  );
}
