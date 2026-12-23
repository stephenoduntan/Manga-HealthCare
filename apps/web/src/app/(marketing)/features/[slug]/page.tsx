import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MarketingPageShell } from '@manga/portal-core/components/ecosystem/EcosystemChrome';
import { FeatureDetailView } from '@manga/portal-core/components/marketing/FeatureDetailView';
import {
  PATIENT_FEATURES,
  findFeatureBySlug,
} from '@manga/portal-core/data/marketingCatalog';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export function generateStaticParams() {
  return PATIENT_FEATURES.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const feature = findFeatureBySlug('marketing', slug);
  if (!feature) {
    return buildMarketingMetadata({
      surface: 'marketing',
      path: `/features/${slug}`,
      title: 'Product Not Found — Manga Healthcare',
      description: 'Explore Manga Healthcare Nigerian telemedicine products.',
    });
  }
  return buildMarketingMetadata({
    surface: 'marketing',
    path: `/features/${feature.slug}`,
    title: `${feature.title} — Manga Healthcare Products`,
    description: feature.tagline,
  });
}

export default async function PatientFeatureDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const feature = findFeatureBySlug('marketing', slug);
  if (!feature) notFound();

  return (
    <MarketingPageShell activeSurface="marketing">
      <FeatureDetailView feature={feature} surface="marketing" />
    </MarketingPageShell>
  );
}
