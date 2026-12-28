'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Calendar,
  CalendarRange,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileCheck2,
  FileText,
  Lock,
  MessageSquare,
  PhoneCall,
  Pill,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Video,
} from 'lucide-react';
import type { SpecialtyCatalogItem } from '@manga/portal-core/data/marketingCatalog';

const FALLBACK_CLINICAL_PHOTO = '/images/marketing/ongoing-consultation-call.jpg';

/* -------------------------------------------------------------------------- */
/* 1. Hero Clinical Encounter Image with Safe Fallback                        */
/* -------------------------------------------------------------------------- */

export function SpecialtyHeroImage({ specialty }: { specialty: SpecialtyCatalogItem }) {
  const [src, setSrc] = useState(specialty.heroImageUrl);

  useEffect(() => {
    setSrc(specialty.heroImageUrl);
  }, [specialty.heroImageUrl]);

  const modeBadge = specialty.careMode.includes('Instant')
    ? 'Instant & Scheduled'
    : specialty.category === 'partner'
    ? 'PAT-XXXX Verified'
    : 'Scheduled Slots';

  return (
    <div className="relative rounded-[28px] overflow-hidden border border-[#e6e3dc] bg-[#e1f4df]/40 shadow-[0_22px_54px_rgba(75,68,57,0.10)] aspect-[4/3] sm:aspect-[16/11] w-full h-[480px] lg:h-[720px]">
      <img
        src={src}
        alt={specialty.heroImageAlt}
        onError={() => {
          if (src !== FALLBACK_CLINICAL_PHOTO) setSrc(FALLBACK_CLINICAL_PHOTO);
        }}
        className="w-full h-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent pointer-events-none" />

      {/* <div className="absolute bottom-3.5 left-3.5 right-3.5 sm:bottom-5 sm:left-5 sm:right-5 bg-white/95 backdrop-blur-md rounded-2xl px-4 py-3 border border-white/70 shadow-lg flex items-center justify-between gap-3">
        <div className="min-w-0 flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#31ce01] shrink-0" />
          <div className="min-w-0">
            <strong className="text-xs font-semibold text-[#080331] block truncate">
              {specialty.clinicalFocusLabel}
            </strong>
            <span className="text-[11px] text-[#5a5c63] block truncate">
              {specialty.regulatoryBody}
            </span>
          </div>
        </div>
        <span className="bg-[#e1f4df] text-[#0a3922] text-[10px] font-semibold px-2.5 py-1 rounded-full shrink-0 whitespace-nowrap">
          {modeBadge}
        </span>
      </div> */}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Provider Accreditation Standards (TrustAnchorBar Layout & Marquee)      */
/* -------------------------------------------------------------------------- */

const ACCREDITATION_ICONS = [ShieldCheck, FileCheck2, CalendarRange, Lock];

export function SpecialtyAccreditationBar({ specialty }: { specialty: SpecialtyCatalogItem }) {
  const items = specialty.requirementsForProviders.map((req, idx) => ({
    icon: ACCREDITATION_ICONS[idx % ACCREDITATION_ICONS.length]!,
    title: req,
  }));

  const renderItem = (item: (typeof items)[number], keyPrefix: string, idx: number) => {
    const Icon = item.icon;
    return (
      <div
        key={`${keyPrefix}-${idx}`}
        className="flex items-center gap-3 shrink-0"
      >
        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center shrink-0 text-[#0a3922] bg-[#222326]/5">
          <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
        </div>
        <div className="min-w-0 max-w-[230px] sm:max-w-[250px]">
          <strong className="text-xs font-semibold text-[#222326] block leading-snug">
            {item.title}
          </strong>
        </div>
      </div>
    );
  };

  return (
    <section
      aria-label="Provider Accreditation Standards"
      className="w-full py-6 sm:py-8"
    >
      <style>{`
        @keyframes manga-spec-accreditation-marquee {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
        .manga-spec-accreditation-track {
          animation: manga-spec-accreditation-marquee 28s linear infinite;
        }
        .manga-spec-accreditation-viewport:hover .manga-spec-accreditation-track,
        .manga-spec-accreditation-viewport:active .manga-spec-accreditation-track {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .manga-spec-accreditation-viewport {
            overflow-x: auto;
          }
          .manga-spec-accreditation-track {
            animation: none;
          }
        }
      `}</style>

      {/* <div className="max-w-7xl mx-auto px-4 md:px-8 text-center mb-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#0f3e17]">
          <ShieldCheck className="w-3.5 h-3.5" />
          Provider Accreditation Standards • {specialty.regulatoryBody}
        </span>
      </div> */}

      {/* Mobile / Small Screen Auto-Scrolling Horizontal Marquee */}
      <div
        className="lg:hidden manga-spec-accreditation-viewport relative overflow-hidden py-4"
        style={{
          maskImage:
            'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
          WebkitMaskImage:
            'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
        }}
      >
        <div className="manga-spec-accreditation-track flex w-max items-center will-change-transform">
          <div className="flex items-center gap-7 pr-7">
            {items.map((item, idx) => renderItem(item, 'primary', idx))}
          </div>
          <div aria-hidden="true" className="flex items-center gap-7 pr-7">
            {items.map((item, idx) => renderItem(item, 'clone', idx))}
          </div>
        </div>
      </div>

      {/* Desktop Static Centered Row */}
      <div className="hidden lg:flex max-w-7xl mx-auto px-6 py-4 flex-row flex-wrap xl:flex-nowrap gap-7 xl:gap-8 overflow-hidden justify-center items-center">
        {items.map((item, idx) => renderItem(item, 'desktop', idx))}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Clinical Scope Carousel (Braiding Palace "What changes when you join")  */
/* -------------------------------------------------------------------------- */

const CARD_THEMES = [
  { bg: '#e7efe9', dark: false, category: 'Clinical Care' },
  { bg: '#f3ede4', dark: false, category: 'Assessment' },
  { bg: '#e9edf3', dark: false, category: 'Continuity' },
  { bg: '#e1f4df', dark: false, category: 'Safety & Rx' },
  { bg: '#0a3922', dark: true, category: 'Full Care Loop' },
];

export function SpecialtyClinicalScopeCarousel({
  specialty,
}: {
  specialty: SpecialtyCatalogItem;
}) {
  const scrollRef = useRef<HTMLUListElement>(null);
  const [flippedIndices, setFlippedIndices] = useState<Record<number, boolean>>({});
  const [progress, setProgress] = useState(0);

  const cards = specialty.conditionsOrServices.map((service, idx) => {
    const theme = CARD_THEMES[idx % CARD_THEMES.length]!;
    return {
      id: `${specialty.slug}-scope-${idx}`,
      category: theme.category,
      bg: theme.bg,
      dark: theme.dark,
      title: service,
      stepLabel: `Scope 0${idx + 1}`,
      bullets: [
        `Evaluated by verified ${specialty.shortTitle} professionals governed by ${specialty.regulatoryBody.split('(')[0]!.trim()}.`,
        specialty.category === 'partner'
          ? 'Accessed strictly through PAT-XXXX lookup with immutable NDPR audit logging.'
          : 'Documented inside structured SOAP records with severe allergy alerts pinned automatically.',
        specialty.category === 'partner'
          ? 'Zero hardware changes required—works cleanly from any reception browser or tablet.'
          : 'Includes 3G-resilient Video, Audio, or Text Chat plus clear next-step care instructions.',
      ],
    };
  });

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) {
      setProgress(0);
      return;
    }
    setProgress(Math.min(1, Math.max(0, el.scrollLeft / maxScroll)));
  };

  const scrollByCard = (direction: 1 | -1) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 380, behavior: 'smooth' });
  };

  const toggleFlip = (idx: number) => {
    setFlippedIndices((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <section
      aria-labelledby="clinical-scope-title"
      className="overflow-hidden bg-white py-16 lg:py-24 border-y border-[#efeeeb]"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-8 xl:px-0 flex flex-col gap-3.5">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0f3e17]">
          What This Specialty Offers
        </span>
        <h2
          id="clinical-scope-title"
          className="font-serif text-3xl sm:text-4xl lg:text-[44px] max-w-[760px] text-[#080331] font-normal leading-[1.08] tracking-[-0.03em]"
        >
          Clinical scope &amp; care services
        </h2>
        <p className="text-sm sm:text-base max-w-[760px] text-[#5a5c63] leading-relaxed">
          {specialty.summary}
        </p>
      </div>

      <div className="relative mt-10 lg:mt-14">
        <ul
          ref={scrollRef}
          onScroll={handleScroll}
          aria-label="Clinical scope and care services"
          className="flex snap-x snap-mandatory gap-4 sm:gap-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-4 sm:px-8 lg:px-[max(32px,calc((100vw-1280px)/2))] scroll-px-4 sm:scroll-px-8"
        >
          {cards.map((card, idx) => {
            const isFlipped = Boolean(flippedIndices[idx]);
            return (
              <li
                key={card.id}
                className="relative h-[280px] w-[300px] shrink-0 snap-start [perspective:1600px] sm:h-[320px] sm:w-[364px]"
              >
                <div
                  className="relative size-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] [transform-style:preserve-3d] motion-reduce:transition-none"
                  style={{ transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
                >
                  {/* Front Face */}
                  <div
                    aria-hidden={isFlipped}
                    className={`absolute inset-0 flex flex-col overflow-hidden rounded-2xl p-6 [backface-visibility:hidden] sm:p-8 justify-end ${
                      card.dark ? 'text-white' : 'text-[#080331]'
                    }`}
                    style={{ backgroundColor: card.bg }}
                  >
                    {/* Embedded Mini Clinical Preview Card */}
                    <div aria-hidden="true" className="hidden absolute inset-0 pointer-events-none">
                      <div className="absolute left-1/2 -translate-x-1/2 top-8 sm:top-10 w-[84%] rounded-2xl bg-white border border-black/[0.06] shadow-[0_14px_30px_rgba(15,15,18,0.08)] p-4 sm:p-5 space-y-3 text-left text-[#080331]">
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-neutral-100">
                          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17] bg-[#e1f4df] px-2.5 py-0.5 rounded-full">
                            {card.stepLabel}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] text-[#5a5c63] font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#31ce01]" />
                            Verified
                          </span>
                        </div>
                        <div className="space-y-2">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#747679] block">
                            {specialty.shortTitle} Encounter
                          </span>
                          <p className="text-xs sm:text-[13px] font-medium text-[#080331] leading-snug line-clamp-2">
                            {card.title}
                          </p>
                        </div>
                        <div className="space-y-1.5 pt-1">
                          <div className="rounded-xl bg-[#f8f3eb] px-3 py-2 flex items-center justify-between text-[10px]">
                            <span className="text-[#5a5c63]">Bio-Data &amp; Allergies</span>
                            <strong className="text-[#0f3e17]">Pinned</strong>
                          </div>
                          <div className="rounded-xl bg-[#f8f3eb] px-3 py-2 flex items-center justify-between text-[10px]">
                            <span className="text-[#5a5c63]">Privacy Shield</span>
                            <strong className="text-[#080331]">NDPR Encrypted</strong>
                          </div>
                          <div className="rounded-xl bg-[#f8f3eb] px-3 py-2 flex items-center justify-between text-[10px]">
                            <span className="text-[#5a5c63]">Documentation</span>
                            <strong className="text-[#080331]">SOAP / PDF Ready</strong>
                          </div>
                        </div>
                      </div>

                      {/* Smooth Gradient Fade */}
                      <div
                        className="absolute inset-x-0 top-[210px] bottom-0 sm:top-[245px]"
                        style={{
                          backgroundImage: `linear-gradient(180deg, ${card.bg}00 0%, ${card.bg}e8 52%, ${card.bg} 100%)`,
                        }}
                      />
                    </div>

                    <div className="relative flex flex-col h-full justify-between gap-1.5 pr-12">
                      <p className="text-sm sm:text-[15px] leading-5 opacity-75">
                        {card.category}
                      </p>
                      <h3 className="font-serif text-xl sm:text-[23px] font-normal leading-[1.22] tracking-[-0.015em]">
                        {card.title}
                      </h3>
                    </div>
                  </div>

                  {/* Back Face */}
                  <div
                    id={card.id}
                    aria-hidden={!isFlipped}
                    className={`absolute inset-0 flex flex-col overflow-hidden rounded-2xl p-6 [backface-visibility:hidden] sm:p-8 [transform:rotateY(180deg)] ${
                      card.dark ? 'text-white' : 'text-[#080331]'
                    }`}
                    style={{ backgroundColor: card.bg }}
                  >
                    {/* <p className="text-sm sm:text-[15px] leading-5 opacity-75">{card.category}</p>
                    <p className="font-serif text-xl sm:text-[22px] font-normal mt-1.5 leading-[1.22]">
                      {card.title}
                    </p> */}
                    <ul className="mt-6 flex flex-col">
                      {card.bullets.map((bullet) => (
                        <li
                          key={bullet}
                          className={`flex items-start gap-3 border-t py-3.5 text-xs sm:text-sm leading-relaxed ${
                            card.dark ? 'border-white/20 text-[#e1f4df]' : 'border-[#080331]/10 text-[#222326]'
                          }`}
                        >
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              card.dark ? 'text-[#7ed99a]' : 'text-[#0f3e17]'
                            }`}
                          />
                          <span className="min-w-0 flex-1">{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Bottom-Right Flip Toggle Button (+ / ×) */}
                {/* <div className="absolute bottom-6 right-6 sm:bottom-8 sm:right-8 z-10">
                  <button
                    type="button"
                    aria-expanded={isFlipped}
                    aria-controls={card.id}
                    aria-label={isFlipped ? `Close details for: ${card.title}` : `Read more about: ${card.title}`}
                    onClick={() => toggleFlip(idx)}
                    className={`flex size-9 shrink-0 items-center justify-center rounded-full transition-transform hover:scale-105 cursor-pointer ${
                      card.dark ? 'bg-[#fcfcfc]' : 'bg-[#080331]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="relative size-4 transition-transform duration-300 ease-out"
                      style={{ transform: isFlipped ? 'rotate(45deg)' : 'rotate(0deg)' }}
                    >
                      <span
                        className={`absolute left-0 top-[7.1px] h-[1.8px] w-4 rounded-[1px] ${
                          card.dark ? 'bg-[#080331]' : 'bg-white'
                        }`}
                      />
                      <span
                        className={`absolute left-[7.1px] top-0 h-4 w-[1.8px] rounded-[1px] ${
                          card.dark ? 'bg-[#080331]' : 'bg-white'
                        }`}
                      />
                    </span>
                  </button>
                </div> */}
              </li>
            );
          })}
        </ul>

        {/* Floating Next Arrow Control */}
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-8 xl:px-0 pointer-events-none absolute inset-x-0 top-0 hidden sm:block">
          <div className="relative h-[480px]">
            <button
              type="button"
              aria-label="Next care service card"
              onClick={() => scrollByCard(1)}
              className="pointer-events-auto absolute right-2 xl:-right-6 top-1/2 flex size-[48px] -translate-y-1/2 items-center justify-center rounded-full bg-[#080331] text-white shadow-[0_6px_18px_-4px_rgba(18,13,23,0.22)] transition-transform hover:scale-105 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom-Right Scroll Progress Track */}
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-8 xl:px-0 mt-7 flex items-center justify-end gap-4">
        {/* <span className="text-xs text-[#747679]">
          Tap <strong className="text-[#080331]">+</strong> on any card to inspect clinical care details.
        </span> */}
        <div
          aria-hidden="true"
          className="relative h-1 w-[160px] sm:w-[260px] max-w-full overflow-hidden rounded-full bg-[#e6e3dc]"
        >
          <span
            className="absolute inset-y-0 rounded-full bg-[#080331] transition-[left] duration-150"
            style={{ width: '40%', left: `${progress * 60}%` }}
          />
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Patient Process Section (Braiding Palace "THE PROCESS" on #000a05)      */
/* -------------------------------------------------------------------------- */

const PROCESS_META = [
  {
    pill: 'Triage',
    title: 'Safety check before booking',
    icon: ShieldAlert,
    checks: [
      '8-point acute red-flag symptom check',
      '₦0 halt with 112 / 767 ambulance routing',
      'Allergies & bio-data verified once',
    ],
  },
  {
    pill: 'Book',
    title: 'Match with a verified specialist',
    icon: Calendar,
    checks: [
      'Live calendar slots with blocked dates hidden',
      'Filter clinicians by specialty & language',
      '45m & 5m automated visit reminders',
    ],
  },
  {
    pill: 'Consult',
    title: 'Speak privately from any browser',
    icon: Video,
    checks: [
      'Seamless HD Video, Audio & 3G Text Chat',
      'Upload rash photos or lab slips in chat',
      'Zero app download required to join',
    ],
  },
  {
    pill: 'Continuity',
    title: 'Signed records & PAT-XXXX handoff',
    icon: FileText,
    checks: [
      'MDCN-stamped PDF e-prescription & SOAP notes',
      'Accepted at accredited partner pharmacies & labs',
      'Optional 14-day follow-up continuity add-on',
    ],
  },
];

function computeEasedStepProgress(rawProgress: number, maxIndex: number): number {
  const clamped = Math.min(Math.max(rawProgress, 0), maxIndex);
  const floor = Math.floor(clamped);
  const frac = clamped - floor;
  if (floor >= maxIndex) return maxIndex;

  // Hold each step comfortably in view during the middle ~40% of its scroll slice,
  // then smoothly ease across the boundary into the adjacent step.
  const holdStart = 0.25;
  const holdEnd = 0.75;
  if (frac <= holdStart) return floor;
  if (frac >= holdEnd) return floor + 1;

  const t = (frac - holdStart) / (holdEnd - holdStart);
  const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  return floor + eased;
}

export function SpecialtyPatientProcessSection({
  specialty,
  viewerSurface,
}: {
  specialty: SpecialtyCatalogItem;
  viewerSurface: 'marketing' | 'doctor' | 'partner';
}) {
  const [activeStep, setActiveStep] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);

  const steps = specialty.howItWorksForPatients.map((desc, idx) => {
    const meta = PROCESS_META[idx % PROCESS_META.length]!;
    return {
      index: idx,
      pill: meta.pill,
      title: meta.title,
      description: desc,
      icon: meta.icon,
      checks: meta.checks,
    };
  });

  useEffect(() => {
    let rafId = 0;

    const updateFromScroll = () => {
      rafId = 0;
      const trackEl = trackRef.current;
      if (!trackEl) return;
      const rect = trackEl.getBoundingClientRect();
      const scrollable = trackEl.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return;
      const maxIndex = Math.max(0, steps.length - 1);
      const scrolled = Math.min(Math.max(-rect.top, 0), scrollable);
      const ratio = scrolled / scrollable;
      const rawProgress = ratio * maxIndex;
      const easedProgress = computeEasedStepProgress(rawProgress, maxIndex);
      const nextIdx = Math.min(maxIndex, Math.max(0, Math.round(easedProgress)));
      setScrollProgress((prev) => (Math.abs(prev - easedProgress) < 0.002 ? prev : easedProgress));
      setActiveStep((prev) => (prev === nextIdx ? prev : nextIdx));
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateFromScroll);
    };

    updateFromScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [steps.length]);

  const scrollToStep = (idx: number) => {
    setActiveStep(idx);
    setScrollProgress(idx);
    const trackEl = trackRef.current;
    if (!trackEl) return;
    const scrollable = trackEl.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return;
    const maxIndex = Math.max(1, steps.length - 1);
    const trackTop = window.scrollY + trackEl.getBoundingClientRect().top;
    const targetOffset = trackTop + (idx / maxIndex) * scrollable;
    window.scrollTo({ top: targetOffset, behavior: 'smooth' });
  };

  const current = steps[activeStep] || steps[0]!;

  return (
    <section
      aria-labelledby="specialty-process-title"
      className="w-full py-16 lg:py-20 px-4 sm:px-8"
    >
      <div className="mx-auto w-full max-w-7xl flex flex-col gap-6 lg:gap-8">
        <div className="flex flex-col gap-3 text-center lg:text-left">
          <p className="text-xs font-semibold uppercase tracking-[1.4px] text-[#7ed99a]">
            {viewerSurface === 'marketing'
              ? 'HOW IT WORKS FOR PATIENTS'
              : 'PATIENT EXPERIENCE JOURNEY'}
          </p>
          <h2
            id="specialty-process-title"
            className="font-serif text-3xl sm:text-4xl lg:text-[44px] text-white font-normal leading-[1.08] tracking-[-0.03em]"
          >
            From safety check to continuity of care
          </h2>
        </div>

        {/* On-scroll sticky progression track */}
        <div
          ref={trackRef}
          className="relative"
          style={{ minHeight: `${Math.max(3, steps.length) * 75}vh` }}
        >
          <div className="sticky top-32 sm:top-56 py-4 lg:py-8">
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,560px)_minmax(0,460px)] items-center justify-between gap-8 lg:gap-16 xl:gap-28">
              {/* Left Interactive Visual Stage */}
              <div className="w-full max-w-[579px] mx-auto lg:mx-0">
                <div className="relative overflow-hidden p-5 sm:p-8 min-h-[360px] sm:min-h-[400px] flex flex-col justify-between items-center gap-6">
                  {/* Tilted Background Card */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-10 right-8 top-12 bottom-24 -rotate-[6deg] rounded-[32px] bg-gradient-to-r from-[#0f3120]/80 to-[#143d28]/55 border border-white/5"
                  />

                  {/* Foreground Dynamic Clinical Preview Card */}
                  <div
                    key={`card-${activeStep}`}
                    className="relative z-10 w-full mt-2 sm:mt-4 rounded-[24px] border border-white/15 bg-white text-[#080331] shadow-[0_30px_60px_-12px_rgba(0,0,0,0.45)] p-5 sm:p-7 space-y-4 transition-all duration-500 ease-out"
                  >
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-neutral-100">
                      <span className="text-sm sm:text-base font-semibold text-[#080331]">
                        {current.pill === 'Triage' && 'Safety Screening'}
                        {current.pill === 'Book' && `${specialty.shortTitle} Schedule`}
                        {current.pill === 'Consult' && 'Encrypted Care Room'}
                        {current.pill === 'Continuity' && 'Signed Care Record'}
                      </span>
                    </div>

                    {activeStep === 0 && (
                      <div className="space-y-2.5 text-xs">
                        <div className="rounded-xl bg-[#f8f3eb] px-3.5 py-2.5 flex items-center justify-between">
                          <span className="text-[#5a5c63]">Acute chest pain / stroke signs</span>
                          <strong className="text-[#0f3e17]">Cleared</strong>
                        </div>
                        <div className="rounded-xl bg-[#f8f3eb] px-3.5 py-2.5 flex items-center justify-between">
                          <span className="text-[#5a5c63]">Breathing distress / bleeding</span>
                          <strong className="text-[#0f3e17]">Cleared</strong>
                        </div>
                        <div className="rounded-xl bg-[#ffede8] border border-[#ff643b]/30 px-3.5 py-2.5 flex items-center gap-2 text-[#080331]">
                          <AlertTriangle className="w-4 h-4 text-[#ff643b] shrink-0" />
                          <span>Allergy note pinned before clinician handoff</span>
                        </div>
                      </div>
                    )}

                    {activeStep === 1 && (
                      <div className="space-y-3 text-xs">
                        <div className="space-y-1">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#747679]">
                            SELECTED SPECIALTY
                          </span>
                          <p className="rounded-xl bg-[#f6f6f8] px-3.5 py-2.5 text-sm font-medium text-[#080331]">
                            {specialty.shortTitle}
                          </p>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-[11px] font-semibold">
                          <span className="py-2 rounded-xl bg-[#f8f3eb] text-[#080331] text-center">
                            Tue 10:00
                          </span>
                          <span className="py-2 rounded-xl bg-[#0a3922] text-white text-center">
                            Wed 14:30
                          </span>
                          <span className="py-2 rounded-xl bg-[#f8f3eb] text-[#080331] text-center">
                            Thu 11:00
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5a5c63]">
                          Automated 45-min &amp; 5-min reminders included.
                        </p>
                      </div>
                    )}

                    {activeStep === 2 && (
                      <div className="space-y-3 text-xs">
                        <div className="flex items-center gap-1.5 bg-[#f6f6f8] p-1 rounded-full">
                          <span className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-full bg-[#0a3922] text-white font-semibold">
                            <Video className="w-3.5 h-3.5" /> Video
                          </span>
                          <span className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-full text-[#5a5c63] font-semibold">
                            <PhoneCall className="w-3.5 h-3.5" /> Audio
                          </span>
                          <span className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-full text-[#5a5c63] font-semibold">
                            <MessageSquare className="w-3.5 h-3.5" /> 3G Chat
                          </span>
                        </div>
                        <div className="rounded-xl bg-[#f8f3eb] px-3.5 py-3 flex items-center gap-2.5">
                          <Camera className="w-4 h-4 text-[#4865ff] shrink-0" />
                          <div>
                            <strong className="block text-[#080331]">In-session media &amp; lab upload</strong>
                            <span className="text-[10px] text-[#747679]">
                              Switch modes seamlessly without losing notes.
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {activeStep >= 3 && (
                      <div className="space-y-2.5 text-xs">
                        <div className="rounded-xl bg-[#f8f3eb] px-3.5 py-2.5 flex items-center justify-between">
                          <span className="inline-flex items-center gap-2 text-[#080331] font-semibold">
                            <Pill className="w-4 h-4 text-[#0f3e17]" /> Signed PDF E-Prescription
                          </span>
                          <span className="font-mono text-[10px] font-bold text-[#0f3e17]">
                            PAT-48291
                          </span>
                        </div>
                        <div className="rounded-xl bg-[#f8f3eb] px-3.5 py-2.5 flex items-center justify-between">
                          <span className="inline-flex items-center gap-2 text-[#080331] font-semibold">
                            <FileText className="w-4 h-4 text-[#4865ff]" /> SOAP Summary &amp; Referral
                          </span>
                          <span className="text-[10px] font-semibold text-[#0f3e17]">Saved</span>
                        </div>
                        <div className="rounded-xl bg-[#e1f4df]/70 px-3.5 py-2 flex items-center gap-2 text-[11px] text-[#0f3e17]">
                          <ShieldCheck className="w-4 h-4 shrink-0" />
                          <span>Therapy notes remain shielded under NDPR.</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Floating Pill Tab Dock */}
                  <div className="relative z-10 flex flex-wrap sm:flex-nowrap items-center justify-center gap-1.5 sm:gap-2 rounded-[28px] sm:rounded-full bg-[#0d2418]/10 backdrop-blur-md border border-white/5 p-2 shadow-[0_14px_28px_-6px_rgba(0,0,0,0.45)] max-w-max">
                    {steps.map((step, idx) => {
                      const Icon = step.icon;
                      const isActive = idx === activeStep;
                      return (
                        <button
                          key={step.pill + idx}
                          type="button"
                          onClick={() => scrollToStep(idx)}
                          className={`inline-flex items-center gap-1.5 rounded-full py-2 pl-3 pr-3.5 text-xs font-medium transition-all cursor-pointer select-none ${
                            isActive
                              ? 'bg-[#e1f4df] text-[#000a05] shadow-md scale-[1.03]'
                              : 'bg-white/10 text-white/80 hover:bg-white/15'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span>{step.pill}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Step Narrative Column (Directional vertical scroll-in / scroll-out stack) */}
              <div className="relative w-full min-h-[300px] sm:min-h-[320px] overflow-hidden flex items-center">
                {steps.map((step, idx) => {
                  const delta = idx - scrollProgress;
                  const absDelta = Math.abs(delta);
                  const isCurrent = idx === activeStep;
                  const translateY = Math.max(-130, Math.min(130, delta * 115));
                  const opacity = absDelta >= 1 ? 0 : Math.pow(1 - absDelta, 1.35);
                  const scale = 1 - Math.min(absDelta, 1) * 0.035;

                  return (
                    <div
                      key={`narrative-${step.pill}-${idx}`}
                      aria-hidden={!isCurrent}
                      className={`absolute inset-x-0 flex flex-col items-start gap-6 will-change-transform ${
                        isCurrent ? 'pointer-events-auto z-10' : 'pointer-events-none z-0'
                      }`}
                      style={{
                        transform: `translate3d(0, ${translateY}%, 0) scale(${scale})`,
                        opacity,
                        transition:
                          'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms linear',
                      }}
                    >
                      <div className="flex w-full flex-col items-start gap-5">
                        <div className="flex w-full flex-col gap-3">
                          <p className="text-xs font-semibold tracking-[1.4px] text-[#7ed99a] uppercase">
                            STEP 0{idx + 1}
                          </p>
                          <h3 className="font-serif text-2xl sm:text-3xl text-white font-normal leading-[1.15]">
                            {step.title}
                          </h3>
                          <p className="text-sm sm:text-base text-[#b8c7bf] leading-relaxed">
                            {step.description}
                          </p>
                        </div>
                      </div>

                      <ul className="flex flex-col gap-3 w-full">
                        {step.checks.map((item) => (
                          <li
                            key={item}
                            className="flex items-center gap-3 text-sm sm:text-[15px] text-[#dce7e1]"
                          >
                            <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-[#7ed99a]">
                              <Check className="w-3 h-3" />
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Specialties Overview Hero Workspace Mockup (No Pricing Displayed)       */
/* -------------------------------------------------------------------------- */

export function SpecialtyCareWorkspaceMockup() {
  const clinicians = [
    {
      initials: 'AO',
      name: 'Dr. Amaka Okafor',
      role: 'Psychiatry',
      license: 'MDCN-59214',
      langs: 'EN • IG',
      slot: 'Wed 14:30',
      badgeTone: 'bg-[#e1f4df] text-[#0a3922]',
      avatarBg: 'bg-[#0a3922] text-[#e1f4df]',
    },
    {
      initials: 'IB',
      name: 'Dr. Ibrahim Bello',
      role: 'Cardiology',
      license: 'MDCN-62108',
      langs: 'EN • HA',
      slot: 'Thu 10:00',
      badgeTone: 'bg-[#ebf0f8] text-[#4865ff]',
      avatarBg: 'bg-[#080331] text-white',
    },
    {
      initials: 'TN',
      name: 'Dr. Tosin Nwosu',
      role: 'Pediatrics',
      license: 'MDCN-71402',
      langs: 'EN • YO',
      slot: 'Today 16:00',
      badgeTone: 'bg-[#ffede8] text-[#ff643b]',
      avatarBg: 'bg-[#b1dbb8] text-[#0a3922]',
    },
  ];

  return (
    <div className="w-full max-w-5xl rounded-2xl bg-[#f8f3eb] border border-[#e6e3dc] shadow-[0_20px_50px_rgba(75,68,57,0.08)] overflow-hidden text-left">
      {/* Window Header */}
      <div className="bg-white border-b border-[#efeeeb] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#0a3922] text-[#e1f4df] flex items-center justify-center font-serif text-sm">
            M
          </div>
          <span className="text-xs font-semibold text-[#080331]">
            Specialty Directory &amp; Care Matching
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          <span className="px-3 py-1 rounded-full bg-[#0a3922] text-white font-semibold">
            Mental &amp; Behavioral (6)
          </span>
          <span className="px-3 py-1 rounded-full bg-[#f8f3eb] text-[#080331] font-medium border border-[#e6e3dc]">
            Medical (11)
          </span>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Clinicians On Duty */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#efeeeb] p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-neutral-100">
            <strong className="font-serif text-lg text-[#080331] font-normal">
              Verified Specialists Accepting Visits
            </strong>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#0f3e17] bg-[#e1f4df] px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-[#31ce01]" />
              17 Specialties Live
            </span>
          </div>

          <div className="space-y-2.5">
            {clinicians.map((doc) => (
              <div
                key={doc.license}
                className="rounded-xl bg-[#f8f3eb]/70 border border-[#ece7dc] p-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${doc.avatarBg}`}
                  >
                    {doc.initials}
                  </span>
                  <div className="min-w-0">
                    <strong className="text-xs sm:text-sm text-[#080331] block truncate">
                      {doc.name}
                    </strong>
                    <span className="text-[11px] text-[#5a5c63] flex flex-wrap items-center gap-1.5">
                      <span>{doc.role}</span>
                      <span>•</span>
                      <span className="font-mono text-[10px]">{doc.license}</span>
                      <span>•</span>
                      <span>{doc.langs}</span>
                    </span>
                  </div>
                </div>
                <span className={`text-[11px] font-semibold px-3 py-1 rounded-full inline-flex items-center gap-1.5 shrink-0 ${doc.badgeTone}`}>
                  <Clock className="w-3 h-3" />
                  {doc.slot}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Continuity & Safety Summary */}
        <div className="lg:col-span-4 bg-[#0a3922] text-white rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#b1dbb8]">
              <Stethoscope className="w-3.5 h-3.5" /> Pre-Visit Preparation
            </span>
            <strong className="font-serif text-xl text-white font-normal block leading-snug">
              Every specialty starts with your bio-data ready.
            </strong>
          </div>
          <div className="space-y-2 text-xs">
            <div className="rounded-xl bg-white/10 border border-white/10 px-3 py-2 flex items-center justify-between">
              <span className="text-[#d2f2e3]">Blood Group / Genotype</span>
              <strong className="text-white">O+ / AA</strong>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/10 px-3 py-2 flex items-center justify-between">
              <span className="text-[#d2f2e3]">Allergy Alert</span>
              <strong className="text-[#ffb39f]">Penicillin</strong>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/10 px-3 py-2 flex items-center justify-between">
              <span className="text-[#d2f2e3]">Safety Triage</span>
              <strong className="text-[#7ed99a]">8/8 Cleared</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
