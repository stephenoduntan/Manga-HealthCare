import React from 'react';
import { MarketingPageShell } from '@manga/portal-core/components/ecosystem/EcosystemChrome';
import { GroundcoverContactView } from '@manga/portal-core/components/marketing/GroundcoverContactView';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata = buildMarketingMetadata({
  surface: 'marketing',
  path: '/contact',
  title: 'Contact Manga Healthcare — Support, Onboarding & Partnerships',
  description:
    'Reach the Manga Healthcare team directly for patient support, clinician verification, facility partnerships, or NDPA/NDPR inquiries.',
});

export default function MarketingContactPage() {
  return (
    <MarketingPageShell activeSurface="marketing">
      <GroundcoverContactView surface="marketing" />
    </MarketingPageShell>
  );
}
