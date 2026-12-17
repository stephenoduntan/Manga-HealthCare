import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SpecialtyDetailView } from '@manga/portal-core/components/marketing/SpecialtyDetailView';
import {
  PARTNER_SPECIALTIES,
  findSpecialtyBySlug,
} from '@manga/portal-core/data/marketingCatalog';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export function generateStaticParams() {
  return PARTNER_SPECIALTIES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const specialty = findSpecialtyBySlug(slug, 'partner');
  if (!specialty) {
    return buildMarketingMetadata({
      surface: 'partner',
      path: `/specialties/${slug}`,
      title: 'Facility Specialty Not Found — Manga Healthcare Partners',
      description: 'Partner facility category guides on Manga Healthcare.',
    });
  }
  return buildMarketingMetadata({
    surface: 'partner',
    path: `/specialties/${specialty.slug}`,
    title: `${specialty.title} Partner Guide — Manga Healthcare`,
    description: specialty.tagline,
  });
}

export default async function PartnerSpecialtyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const specialty = findSpecialtyBySlug(slug, 'partner');
  if (!specialty) notFound();

  return <SpecialtyDetailView specialty={specialty} viewerSurface="partner" />;
}
