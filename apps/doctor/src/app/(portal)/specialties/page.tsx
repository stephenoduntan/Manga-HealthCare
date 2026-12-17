import React from 'react';
import type { Metadata } from 'next';
import { SpecialtiesDirectoryView } from '@manga/portal-core/components/marketing/SpecialtiesDirectoryView';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata: Metadata = buildMarketingMetadata({
  surface: 'doctor',
  path: '/specialties',
  title: 'Clinical Specialties Eligible on Manga Healthcare — Doctors & Therapists',
  description:
    'Explore clinical specialties you can offer on Manga Healthcare: General Practitioners (MDCN), Psychiatrists (MDCN), Counsellors (CPCN/CASSON), and Clinical Psychologists (NACP/NPA).',
});

export default function DoctorSpecialtiesPage() {
  return <SpecialtiesDirectoryView viewerSurface="doctor" />;
}
