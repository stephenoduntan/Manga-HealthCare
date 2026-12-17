import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SpecialtyDetailView } from '@manga/portal-core/components/marketing/SpecialtyDetailView';
import {
  CLINICIAN_SPECIALTIES,
  findSpecialtyBySlug,
} from '@manga/portal-core/data/marketingCatalog';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export function generateStaticParams() {
  return CLINICIAN_SPECIALTIES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const specialty = findSpecialtyBySlug(slug, 'clinician');
  if (!specialty) {
    return buildMarketingMetadata({
      surface: 'doctor',
      path: `/specialties/${slug}`,
      title: 'Specialty Not Found — Manga Healthcare Clinicians',
      description: 'Clinical specialty details for doctors and therapists on Manga Healthcare.',
    });
  }
  return buildMarketingMetadata({
    surface: 'doctor',
    path: `/specialties/${specialty.slug}`,
    title: `${specialty.title} Practice Guide — Manga Healthcare`,
    description: specialty.tagline,
  });
}

export default async function DoctorSpecialtyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const specialty = findSpecialtyBySlug(slug, 'clinician');
  if (!specialty) notFound();

  return <SpecialtyDetailView specialty={specialty} viewerSurface="doctor" />;
}
