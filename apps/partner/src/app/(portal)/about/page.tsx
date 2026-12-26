import React from 'react';
import type { Metadata } from 'next';
import { AboutMarketingView } from '@manga/portal-core/components/marketing/AboutMarketingView';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata: Metadata = buildMarketingMetadata({
  surface: 'partner',
  path: '/about',
  title: 'About Manga Healthcare — Partner Fulfillment Network Mission',
  description:
    'Learn how Manga Healthcare unites Nigerian patients, licensed clinicians, and accredited pharmacies, labs, radiology centers, and referral hospitals.',
});

export default function PartnerAboutPage() {
  return <AboutMarketingView activeSurface="partner" />;
}
