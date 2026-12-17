import React from 'react';
import type { Metadata } from 'next';
import { MarketingPageShell } from '@manga/portal-core/components/ecosystem/EcosystemChrome';
import { SpecialtiesDirectoryView } from '@manga/portal-core/components/marketing/SpecialtiesDirectoryView';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata: Metadata = buildMarketingMetadata({
  surface: 'marketing',
  path: '/specialties',
  title: 'Clinical & Partner Specialties — Manga Healthcare Nigeria',
  description:
    'Browse verified clinicians (General Practitioners, Psychiatrists, Counsellors, Clinical Psychologists) and accredited partner facilities (Pharmacies, Labs, Radiology, Referral Hospitals) on Manga Healthcare.',
});

export default function PatientSpecialtiesPage() {
  return (
    <MarketingPageShell activeSurface="marketing">
      <SpecialtiesDirectoryView viewerSurface="marketing" />
    </MarketingPageShell>
  );
}
