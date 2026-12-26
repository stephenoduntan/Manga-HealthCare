import React from 'react';
import { AboutMarketingView } from '@manga/portal-core/components/marketing/AboutMarketingView';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata = buildMarketingMetadata({
  surface: 'doctor',
  path: '/about',
  title: 'About Manga Healthcare — Clinician Network Mission & Values',
  description:
    'Why we built Manga Healthcare, our mission, vision, values, clinical governance differentiators, and open careers.',
});

export default function DoctorAboutPage() {
  return <AboutMarketingView activeSurface="doctor" />;
}
