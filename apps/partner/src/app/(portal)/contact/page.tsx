import React from 'react';
import type { Metadata } from 'next';
import { GroundcoverContactView } from '@manga/portal-core/components/marketing/GroundcoverContactView';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata: Metadata = buildMarketingMetadata({
  surface: 'partner',
  path: '/contact',
  title: 'Contact Partner Network Desk — Manga Healthcare',
  description:
    'Contact Manga Healthcare partner onboarding and technical support for Nigerian pharmacies, diagnostic labs, radiology centers, and referral hospitals.',
});

export default function PartnerContactPage() {
  return <GroundcoverContactView surface="partner" />;
}
