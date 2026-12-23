import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  getFeaturesForSurface,
  type FeatureCatalogItem,
  type MarketingFeatureSurface,
} from '@manga/portal-core/data/marketingCatalog';
import { InteractiveFAQAccordion } from './InteractiveFAQAccordion';
import { TrackedLink } from './TrackedLink';

export function FeatureDetailView({
  feature,
  surface,
}: {
  feature: FeatureCatalogItem;
  surface: MarketingFeatureSurface;
}) {
  const siblings = getFeaturesForSurface(surface).filter((item) => item.slug !== feature.slug);

  const heroBg =
    surface === 'doctor'
      ? 'bg-[#0a3922] text-white'
      : surface === 'partner'
      ? 'bg-[#b1dbb8] text-[#080331]'
      : 'bg-[#e1f4df] text-[#080331]';

  const heroSubText =
    surface === 'doctor' ? 'text-[#d2f2e3]' : 'text-[#0f3e17]';

  const primaryBtnClass =
    surface === 'doctor'
      ? 'bg-[#4865ff] text-white hover:brightness-110'
      : surface === 'partner'
      ? 'bg-[#0a3922] text-white hover:bg-[#0f3e17]'
      : 'bg-[#ff643b] text-white hover:brightness-110';

  const secondaryBtnClass =
    surface === 'doctor'
      ? 'border border-white/30 text-white hover:bg-white/10'
      : 'border border-[#080331]/25 bg-white/80 text-[#080331] hover:bg-white';

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 pt-20 pb-20 space-y-14">
      {/* Breadcrumb */}
      {/* <div className="flex items-center gap-2 text-xs text-[#747679]">
        <Link
          href="/features"
          className="inline-flex items-center gap-1.5 font-semibold text-[#080331] hover:text-[#0f3e17] transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Features</span>
        </Link>
        <span>/</span>
        <span className="text-[#0f3e17] font-medium">{feature.shortTitle}</span>
      </div> */}

      {/* Hero Banner */}
      <section className={`rounded-[32px] p-8 pt-14 sm:p-12 lg:p-14 ${heroBg} space-y-6`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/features"
            className={`inline-flex items-center gap-1.5 text-xs font-semibold transition ${
              surface === 'doctor'
                ? 'text-[#d2f2e3] hover:text-white'
                : 'text-[#0f3e17] hover:text-[#080331]'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Products Overview</span>
          </Link>
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] px-3.5 py-1.5 rounded-full ${
              surface === 'doctor'
                ? 'bg-white/15 text-[#e1f4df]'
                : 'bg-white text-[#0f3e17]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            {feature.badge}
          </span>
        </div>

        <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] font-normal leading-[1.06] tracking-[-0.03em] max-w-4xl">
          {feature.title}
        </h1>

        <p className={`text-base sm:text-lg leading-relaxed max-w-3xl ${heroSubText}`}>
          {feature.tagline}
        </p>

        <div className="pt-2 flex flex-wrap gap-3">
          <TrackedLink
            href={feature.cta.primaryHref}
            eventName="begin_onboarding"
            eventProps={{ surface, feature: feature.slug, placement: 'feature_detail_hero' }}
            className={`px-7 py-3.5 rounded-full text-xs sm:text-sm font-semibold uppercase tracking-wider inline-flex items-center gap-2 transition shadow-sm ${primaryBtnClass}`}
          >
            <span>{feature.cta.primaryLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </TrackedLink>
          <TrackedLink
            href={feature.cta.secondaryHref}
            eventName="cta_click"
            eventProps={{ surface, feature: feature.slug, placement: 'feature_detail_secondary' }}
            className={`px-6 py-3.5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition ${secondaryBtnClass}`}
          >
            <span>{feature.cta.secondaryLabel}</span>
          </TrackedLink>
        </div>
      </section>

      {/* Overview & Platform Contribution */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-[28px] p-7 sm:p-9 border border-[#efeeeb] shadow-[0_10px_24px_rgba(75,68,57,0.06)] space-y-4">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4865ff] block">
            WHAT THIS CAPABILITY DOES
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal">
            Built directly into the Manga workflow
          </h2>
          <p className="text-sm text-[#222326]/85 leading-relaxed">{feature.summary}</p>
          <div className="bg-[#f8f3eb] rounded-2xl p-5 border border-[#efeeeb] space-y-1.5">
            <strong className="text-xs font-semibold uppercase tracking-wider text-[#0f3e17] block">
              Why It Matters Clinically
            </strong>
            <p className="text-xs sm:text-sm text-[#222326]/85 leading-relaxed">
              {feature.problemSolved}
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#ebf0f8] rounded-[28px] p-7 sm:p-9 border border-[#4865ff]/20 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4865ff]">
              <Sparkles className="w-4 h-4" />
              Contribution to Your Experience
            </div>
            <h2 className="font-serif text-2xl text-[#080331] font-normal leading-snug">
              Measurable day-to-day benefit
            </h2>
            <p className="text-xs sm:text-sm text-[#222326]/90 leading-relaxed">
              {feature.experienceContribution}
            </p>
          </div>

          <ul className="space-y-2.5 text-xs sm:text-sm text-[#080331]">
            {feature.keyBenefits.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 4 Detailed Highlights */}
      <section className="space-y-6">
        <div className="max-w-2xl space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17]">
            KEY CAPABILITIES INCLUDED
          </span>
          <h2 className="font-serif text-3xl text-[#080331] font-normal">
            What happens inside this workflow
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {feature.highlights.map((item) => (
            <div
              key={item.title}
              className="bg-white rounded-[24px] p-6 sm:p-7 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.05)] space-y-2"
            >
              <h3 className="font-serif text-xl text-[#080331] font-normal">{item.title}</h3>
              <p className="text-xs sm:text-sm text-[#747679] leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Step-by-step */}
      <section className="space-y-6">
        <h2 className="font-serif text-3xl text-[#080331] font-normal">
          Step-by-step walkthrough
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {feature.howItWorksSteps.map((step) => (
            <div
              key={step.step}
              className="bg-[#f8f3eb] rounded-[24px] p-6 border border-[#e3ddd2] space-y-2.5"
            >
              <span className="inline-block font-mono text-xs font-bold bg-white text-[#0a3922] px-3 py-1 rounded-full border border-[#efeeeb]">
                Step {step.step}
              </span>
              <h3 className="font-serif text-xl text-[#080331] font-normal">{step.title}</h3>
              <p className="text-xs sm:text-sm text-[#222326]/80 leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQs */}
      <section className="max-w-5xl py-16 md:py-24 mx-auto px-4 md:px-6 w-full">
        <InteractiveFAQAccordion
          eyebrow="PRODUCT QUESTIONS"
          title={`Questions about ${feature.shortTitle}`}
          subtitle={`Clear answers to common questions about ${feature.shortTitle} on Manga Healthcare.`}
          faqs={feature.faqs}
        />
      </section>
      

      {/* Sibling Features on Active Domain */}
      <section className="hidden space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal">
            Explore more products on this portal
          </h2>
          <Link href="/features" className="text-xs font-semibold text-[#4865ff] hover:underline">
            All products →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {siblings.map((sib) => (
            <Link
              key={sib.slug}
              href={`/features/${sib.slug}`}
              className="bg-white rounded-2xl p-5 border border-[#efeeeb] hover:border-[#0a3922]/35 shadow-2xs transition flex flex-col justify-between space-y-2 group"
            >
              <div className="space-y-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17]">
                  {sib.badge}
                </span>
                <h3 className="font-serif text-lg text-[#080331] font-normal group-hover:text-[#0f3e17] transition">
                  {sib.shortTitle}
                </h3>
                <p className="text-xs text-[#747679] line-clamp-2 leading-relaxed">{sib.tagline}</p>
              </div>
              <span className="text-xs font-semibold text-[#4865ff] inline-flex items-center gap-1 pt-1">
                Explore details <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
