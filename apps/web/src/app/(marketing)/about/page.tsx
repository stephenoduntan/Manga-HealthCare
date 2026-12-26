import React from 'react';
import { MarketingPageShell } from '@manga/portal-core/components/ecosystem/EcosystemChrome';
import { AboutMarketingView } from '@manga/portal-core/components/marketing/AboutMarketingView';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata = buildMarketingMetadata({
  surface: 'marketing',
  path: '/about',
  title: 'About Manga Healthcare — Safe, Dignified Nigerian Telemedicine',
  description:
    'Learn why we built Manga Healthcare, our mission, vision, core values, clinical safety differentiators, who we serve, and how to join our team.',
});

export default function MarketingAboutPage() {
  return (
    <MarketingPageShell activeSurface="marketing">
      <AboutMarketingView activeSurface="marketing" />
    </MarketingPageShell>
  );
}
