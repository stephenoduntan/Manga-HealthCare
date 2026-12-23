import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FeatureDetailView } from '@manga/portal-core/components/marketing/FeatureDetailView';
import {
  DOCTOR_FEATURES,
  findFeatureBySlug,
} from '@manga/portal-core/data/marketingCatalog';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export function generateStaticParams() {
  return DOCTOR_FEATURES.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const feature = findFeatureBySlug('doctor', slug);
  if (!feature) {
    return buildMarketingMetadata({
      surface: 'doctor',
      path: `/features/${slug}`,
      title: 'Product Not Found — Manga Healthcare Clinicians',
      description: 'Clinician EHR, scheduling, and biweekly payout products on Manga Healthcare.',
    });
  }
  return buildMarketingMetadata({
    surface: 'doctor',
    path: `/features/${feature.slug}`,
    title: `${feature.title} — Clinician Products`,
    description: feature.tagline,
  });
}

export default async function DoctorFeatureDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const feature = findFeatureBySlug('doctor', slug);
  if (!feature) notFound();

  return <FeatureDetailView feature={feature} surface="doctor" />;
}
