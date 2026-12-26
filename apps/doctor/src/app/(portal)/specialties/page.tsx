import React from 'react';
import type { Metadata } from 'next';
import { SpecialtiesDirectoryView } from '@manga/portal-core/components/marketing/SpecialtiesDirectoryView';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata: Metadata = buildMarketingMetadata({
  surface: 'doctor',
  path: '/specialties',
  title: 'Clinical Specialties Eligible on Manga Healthcare — Doctors & Therapists',
  description:
    'Explore all 17 Mental & Behavioral Health and Medical specialties you can practice on Manga Healthcare across Nigeria.',
});

export default function DoctorSpecialtiesPage() {
  return <SpecialtiesDirectoryView viewerSurface="doctor" />;
}
