import React from 'react';
import type { Metadata } from 'next';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';
import { PartnerPublicOnboardingContent } from '@manga/portal-core/components/marketing/PartnerPublicOnboardingContent';

export const metadata: Metadata = buildMarketingMetadata({
  surface: 'partner',
  path: '/getting-started',
  title: 'Partner Facility Accreditation & Onboarding Guide',
  description:
    'Accreditation checklist for Nigerian retail pharmacies (PCN), diagnostic laboratories (MLSCN), radiology centers, and referral hospitals joining Manga Healthcare.',
  keywords: [
    'PCN pharmacy onboarding Nigeria',
    'MLSCN diagnostic lab partner',
    'Manga Healthcare partner accreditation',
  ],
});

export default function PartnerGettingStartedPage() {
  return <PartnerPublicOnboardingContent />;
}
