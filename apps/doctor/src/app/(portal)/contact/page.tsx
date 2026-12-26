import React from 'react';
import { GroundcoverContactView } from '@manga/portal-core/components/marketing/GroundcoverContactView';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata = buildMarketingMetadata({
  surface: 'doctor',
  path: '/contact',
  title: 'Contact Clinician Desk — Manga Healthcare',
  description:
    'Contact Manga Healthcare Operations for MDCN verification, Locum ID (LOC-XXXX) issuance, and biweekly payout reconciliation.',
});

export default function DoctorContactPage() {
  return <GroundcoverContactView surface="doctor" />;
}
