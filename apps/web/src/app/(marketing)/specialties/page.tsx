import React from 'react';
import type { Metadata } from 'next';
import { MarketingPageShell } from '@manga/portal-core/components/ecosystem/EcosystemChrome';
import { SpecialtiesDirectoryView } from '@manga/portal-core/components/marketing/SpecialtiesDirectoryView';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata: Metadata = buildMarketingMetadata({
  surface: 'marketing',
  path: '/specialties',
  title: 'Clinical & Behavioral Specialties — Manga Healthcare Nigeria',
  description:
    'Explore licensed clinicians across Mental & Behavioral Health (Clinical Psychology, Counselling, Psychiatry, Cardiology, Pediatrics, ENT & Allergy) and Medical specialties (General Practice, Dentistry, Dietitian, Family Care, Neurology, Woman\'s Health, Pain Management, Urology, Dermatology, Gastroenterology, and Oncology).',
});

export default function PatientSpecialtiesPage() {
  return (
    <MarketingPageShell activeSurface="marketing">
      <SpecialtiesDirectoryView viewerSurface="marketing" />
    </MarketingPageShell>
  );
}
