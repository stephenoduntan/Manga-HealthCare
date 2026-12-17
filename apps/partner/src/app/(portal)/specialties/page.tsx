import React from 'react';
import type { Metadata } from 'next';
import { SpecialtiesDirectoryView } from '@manga/portal-core/components/marketing/SpecialtiesDirectoryView';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata: Metadata = buildMarketingMetadata({
  surface: 'partner',
  path: '/specialties',
  title: 'Partner Facility Specialties — Pharmacies, Labs, Radiology & Hospitals',
  description:
    'Explore all 4 partner facility specialties on Manga Healthcare: Retail Pharmacy (PCN), Diagnostic Laboratory (MLSCN), Radiology Center, and Referral Hospital (HEFAMAA/MoH).',
});

export default function PartnerSpecialtiesPage() {
  return <SpecialtiesDirectoryView viewerSurface="partner" />;
}
