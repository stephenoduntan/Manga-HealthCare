import type { Metadata } from 'next';
import { getPortalUrl, PortalSurface } from './domains';

export function buildMarketingMetadata(params: {
  surface: PortalSurface;
  path: string;
  title: string;
  description: string;
  keywords?: string[];
}): Metadata {
  const canonicalUrl = getPortalUrl(params.surface, params.path, false);

  return {
    title: params.title,
    description: params.description,
    keywords: params.keywords || [
      'Manga Healthcare',
      'Nigeria telemedicine',
      'MDCN verified doctors',
      'online consultation Nigeria',
      'NDPR healthcare',
      'Paystack telehealth',
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: params.title,
      description: params.description,
      url: canonicalUrl,
      siteName: 'Manga Healthcare',
      locale: 'en_NG',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: params.title,
      description: params.description,
    },
  };
}

export function buildMedicalOrganizationJsonLd(surface: PortalSurface) {
  const url = getPortalUrl(surface, '/', false);
  return {
    '@context': 'https://schema.org',
    '@type': 'MedicalOrganization',
    name: 'Manga Healthcare',
    url,
    areaServed: {
      '@type': 'Country',
      name: 'Nigeria',
    },
    medicalSpecialty: ['PrimaryCare', 'Psychiatric', 'Psychology'],
    description:
      'Non-emergency digital telemedicine platform connecting patients in Nigeria with MDCN-verified doctors and licensed mental health clinicians, backed by mandatory 8-symptom emergency triage (112 redirection), NDPA/NDPR encryption, and accredited pharmacy/lab fulfillment.',
  };
}

export function buildFaqPageJsonLd(faqs: Array<{ question: string; answer: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}
