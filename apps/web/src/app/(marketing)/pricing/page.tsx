import React from 'react';
import { MarketingPageShell } from '@manga/portal-core/components/ecosystem/EcosystemChrome';
import { SupercutPricingView } from '@manga/portal-core/components/marketing/SupercutPricingView';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata = buildMarketingMetadata({
  surface: 'marketing',
  path: '/pricing',
  title: 'Transparent NGN Consultation Pricing — Manga Healthcare',
  description:
    'Simple pay-per-visit pricing in Nigerian Naira for General GP (₦10,000) and Therapy (₦15,000), with optional 14-day follow-up add-ons and Paystack Card, Bank Transfer, and USSD.',
});

export default function PatientPricingPage() {
  return (
    <MarketingPageShell activeSurface="marketing">
      <SupercutPricingView />
    </MarketingPageShell>
  );
}
