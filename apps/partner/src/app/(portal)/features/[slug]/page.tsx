import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FeatureDetailView } from '@manga/portal-core/components/marketing/FeatureDetailView';
import {
  PARTNER_FEATURES,
  findFeatureBySlug,
} from '@manga/portal-core/data/marketingCatalog';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export function generateStaticParams() {
  return PARTNER_FEATURES.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const feature = findFeatureBySlug('partner', slug);
  if (!feature) {
    return buildMarketingMetadata({
      surface: 'partner',
      path: `/features/${slug}`,
      title: 'Product Not Found — Manga Healthcare Partners',
      description: 'Explore digital order lookup and fulfillment products on Manga Healthcare.',
    });
  }
  return buildMarketingMetadata({
    surface: 'partner',
    path: `/features/${feature.slug}`,
    title: `${feature.title} — Partner Portal Products`,
    description: feature.tagline,
  });
}

export default async function PartnerFeatureDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const feature = findFeatureBySlug('partner', slug);
  if (!feature) notFound();

  return <FeatureDetailView feature={feature} surface="partner" />;
}
