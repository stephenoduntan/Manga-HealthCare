import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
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

  const surfaceLabel =
    surface === 'doctor'
      ? 'Clinician Workspace'
      : surface === 'partner'
      ? 'Partner Network'
      : 'Patient Portal';

  const primaryBtnClass =
    surface === 'doctor'
      ? 'bg-[#4865ff] text-white hover:brightness-110'
      : surface === 'partner'
      ? 'bg-[#0a3922] text-white hover:bg-[#0f3e17]'
      : 'bg-[#ff643b] text-white hover:brightness-110';

  return (
    <div className="w-full pt-36">
      {/* Hero Banner */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 flex flex-col items-center rounded-[32px] p-8 pt-24 sm:p-12 lg:p-14 space-y-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] px-4 py-2.5 rounded-full bg-white text-[#0f3e17] border border-[#e6e3dc]">
            <ShieldCheck className="w-3.5 h-3.5" />
            {feature.badge}
          </span>
        </div>

        <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] font-normal leading-[1.06] tracking-[-0.03em] max-w-2xl text-center text-[#080331]">
          {feature.title}
        </h1>

        <p className="text-base text-center sm:text-lg leading-relaxed max-w-2xl text-[#5a5c63]">
          {feature.tagline}
        </p>

        <div className="pt-2 flex flex-wrap gap-3">
          <TrackedLink
            href={feature.cta.primaryHref}
            eventName="begin_onboarding"
            eventProps={{ surface, feature: feature.slug, placement: 'feature_detail_hero' }}
            className={`px-7 py-3.5 rounded-full text-xs sm:text-sm font-semibold tracking-wider inline-flex items-center gap-2 transition shadow-sm ${primaryBtnClass}`}
          >
            <span>{feature.cta.primaryLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </TrackedLink>
        </div>
      </section>

      {/* Overview & Platform Contribution (Doxy Independent Clinicians Alternating Split) */}
      <section className="w-full py-16 sm:py-24 px-4 md:px-8">
        <div className="max-w-[1080px] mx-auto space-y-16 lg:space-y-24">
          {/* <div className="max-w-2xl mx-auto text-center space-y-3">
            <span className="inline-flex items-center text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17]">
              Overview &amp; Platform Contribution
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[44px] text-[#080331] font-normal leading-[1.1] tracking-[-0.025em]">
              Built directly into the Manga workflow.
            </h2>
          </div> */}

          {/* Row 1: Left Copy + Right Rounded Visual Frame */}
          <div className="flex flex-col lg:flex-row items-center justify-between gap-10 lg:gap-16">
            <div className="w-full lg:max-w-[430px] space-y-5">
              <h3 className="font-serif text-2xl sm:text-[32px] text-[#080331] font-normal leading-[1.15] tracking-[-0.02em]">
                What {feature.shortTitle} solves
              </h3>
              <p className="text-sm sm:text-base text-[#5a5c63] leading-relaxed">
                {feature.summary}
              </p>
              {/* <div className="border-l-2 border-[#0a3922] pl-4 space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] block">
                  Why It Matters Clinically
                </span>
                <p className="text-sm text-[#222326]/85 leading-relaxed">
                  {feature.problemSolved}
                </p>
              </div> */}
            </div>

            <div className="w-full lg:w-[520px] shrink-0 rounded-xl bg-white border border-[#e8e5de] p-5 sm:p-7 shadow-[0_16px_40px_rgba(75,68,57,0.07)] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                {/* <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] px-3 py-1 rounded-full bg-[#f8f3eb] text-[#0f3e17] border border-[#e6e3dc]">
                  {feature.badge}
                </span> */}
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5a5c63]">
                  <span className="w-2 h-2 rounded-full bg-[#31ce01]" />
                  Active on {surfaceLabel}
                </span>
              </div>

              <div className="bg-[#f8f3eb] rounded-lg p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#747679] uppercase tracking-wider">
                  <span>Live Workflow Sequence</span>
                  {/* <span className="font-mono text-[#0f3e17]">
                    {feature.howItWorksSteps.length} Steps
                  </span> */}
                </div>
                <div className="space-y-2.5">
                  {feature.howItWorksSteps.map((step) => (
                    <div
                      key={step.step}
                      className="bg-white rounded-xl p-3.5 border border-[#e8e5de] flex items-start gap-3"
                    >
                      <span className="font-mono text-[11px] font-semibold bg-[#e1f4df] text-[#0a3922] px-2 py-0.5 rounded-md shrink-0 mt-0.5">
                        {step.step}
                      </span>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <strong className="text-xs sm:text-sm font-semibold text-[#080331] block">
                          {step.title}
                        </strong>
                        <p className="text-[11px] sm:text-xs text-[#5a5c63] line-clamp-2 leading-relaxed">
                          {step.description}
                        </p>
                      </div>
                      <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: Left Rounded Visual Frame + Right Copy & Icon-Bulleted Benefits */}
          <div className="flex flex-col-reverse lg:flex-row items-center justify-between gap-10 lg:gap-16">
            <div className="w-full lg:w-[520px] shrink-0 rounded-xl bg-[#e1f4df]/55 border border-[#b1dbb8]/70 p-5 sm:p-7 space-y-3.5">
              <div className="flex items-center justify-between pb-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17]">
                  {/* <ShieldCheck className="w-3.5 h-3.5" /> */}
                  Core Modules Included
                </span>
                {/* <span className="font-mono text-[10px] font-semibold bg-white text-[#0a3922] px-2.5 py-0.5 rounded-full border border-[#b1dbb8]/60">
                  {feature.shortTitle}
                </span> */}
              </div>

              <div className="space-y-3">
                {feature.highlights.slice(0, 3).map((item, idx) => (
                  <div
                    key={item.title}
                    className="bg-white rounded-xl p-4 border border-[#0f3e17]/10 shadow-2xs flex items-start gap-3.5"
                  >
                    <span className="w-8 h-8 rounded-xl bg-[#f8f3eb] border border-[#e6e3dc] font-mono text-xs font-semibold text-[#0a3922] flex items-center justify-center shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <strong className="text-sm font-semibold text-[#080331] block leading-snug">
                        {item.title}
                      </strong>
                      <p className="text-xs text-[#5a5c63] line-clamp-2 leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="w-full lg:max-w-[430px] space-y-5">
              <h3 className="font-serif text-2xl sm:text-[32px] text-[#080331] font-normal leading-[1.15] tracking-[-0.02em]">
                Measurable day-to-day benefit
              </h3>
              <p className="text-sm sm:text-base text-[#5a5c63] leading-relaxed">
                {feature.experienceContribution}
              </p>
              <ul className="space-y-3.5 pt-1">
                {feature.keyBenefits.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-lg bg-white border border-[#e6e3dc] flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4 h-4 text-[#0a3922]" />
                    </span>
                    <span className="text-sm text-[#080331] font-medium leading-snug pt-0.5">
                      {benefit}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Detailed Highlights (OhMD Dark Green Vertical Card Stack) */}
      <section data-nav-theme="dark" className="w-full bg-[#000a05] py-20 sm:py-28 px-4 sm:px-8">
        <div className="max-w-3xl mx-auto text-center space-y-3.5 mb-12 sm:mb-14">
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] text-white font-normal leading-[1.12] tracking-[-0.025em]">
            What happens inside {feature.shortTitle}
          </h2>
          <p className="text-sm sm:text-base text-[#8a948f] max-w-2xl mx-auto leading-relaxed">
            Built-in clinical safeguards, operational rules, and audit-ready mechanics included out of the box.
          </p>
        </div>

        <div className="max-w-[840px] mx-auto flex flex-col gap-3.5">
          {feature.highlights.map((item, idx) => (
            <div
              key={item.title}
              className="w-full rounded-xl border border-[#8a948f]/5 p-6 sm:px-10 sm:py-9 lg:px-12 lg:py-10 flex flex-col sm:flex-row sm:items-start gap-5 sm:gap-12 lg:gap-16"
              style={{
                background:
                  'linear-gradient(180deg, rgba(30, 49, 41, 0.18) -16%, rgba(30, 49, 41, 0.04) 116%)',
              }}
            >
              <div className="shrink-0 sm:w-24">
                <span className="font-serif text-4xl sm:text-[46px] font-normal text-white leading-none tracking-[-0.03em] block">
                  {String(idx + 1).padStart(2, '0')}
                </span>
              </div>
              <div className="flex-1 space-y-2">
                <h3 className="text-base sm:text-lg font-medium text-[#e4ece8] leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#8a948f] leading-relaxed">
                  {item.detail}
                </p>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#48d46d] pt-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Included in {feature.shortTitle}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Step-by-step (OhMD 3-Card Warm Stone Row) */}
      <section className="w-full py-20 sm:py-28 px-4 sm:px-8">
        <div className="max-w-5xl mx-auto space-y-10 sm:space-y-12">
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] text-[#061b12] font-normal leading-[1.12] tracking-[-0.025em] text-center">
            Step-by-step walkthrough
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-3">
            {feature.howItWorksSteps.map((step) => (
              <div
                key={step.step}
                className="rounded-xl border border-[#e6e4e2] p-7 sm:p-8 min-h-[250px] md:min-h-[340px] flex flex-col justify-between items-start"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(240, 237, 233, 0.8) 0%, rgba(255, 255, 255, 0.65) 100%)',
                }}
              >
                <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-[#061b12] text-white text-xs font-medium tracking-wide">
                  Step {step.step}
                </span>
                <div className="space-y-2.5 pt-10">
                  <h3 className="font-serif text-xl sm:text-[22px] text-[#061b12] font-normal leading-[1.22] tracking-[-0.015em]">
                    {step.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#6e6e6e] leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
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
      <section className="hidden max-w-7xl mx-auto px-4 md:px-8 xl:px-0 pb-20 space-y-5">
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
