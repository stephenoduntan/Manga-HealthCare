import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MarketingPageShell } from '@manga/portal-core/components/ecosystem/EcosystemChrome';
import { SpecialtyDetailView } from '@manga/portal-core/components/marketing/SpecialtyDetailView';
import {
  ALL_SPECIALTIES,
  findSpecialtyBySlug,
} from '@manga/portal-core/data/marketingCatalog';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export function generateStaticParams() {
  return ALL_SPECIALTIES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const specialty = findSpecialtyBySlug(slug);
  if (!specialty) {
    return buildMarketingMetadata({
      surface: 'marketing',
      path: `/specialties/${slug}`,
      title: 'Specialty Not Found — Manga Healthcare',
      description: 'Browse verified clinicians and partner facilities on Manga Healthcare.',
    });
  }
  return buildMarketingMetadata({
    surface: 'marketing',
    path: `/specialties/${specialty.slug}`,
    title: `${specialty.title} — Manga Healthcare Nigeria`,
    description: specialty.tagline,
  });
}

export default async function PatientSpecialtyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const specialty = findSpecialtyBySlug(slug);
  if (!specialty) notFound();

  return (
    <MarketingPageShell activeSurface="marketing">
      <SpecialtyDetailView specialty={specialty} viewerSurface="marketing" />
    </MarketingPageShell>
  );
}
