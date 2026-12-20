'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  FlaskConical,
  HeartPulse,
  MessageSquare,
  PhoneCall,
  Stethoscope,
  Upload,
  Video,
  Wifi,
} from 'lucide-react';
import { PortalLink } from '@manga/portal-core/components/ecosystem/PortalLink';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';
import { trackMarketingEvent } from '@manga/portal-core/lib/analytics';

/**
 * Embedded OhMD-style Product Mockup 1:
 * Interactive Instant Lobby Queue vs. Scheduled 45-Min Therapy Calendar Preview
 */
function LobbyVsScheduleMockup() {
  const [mode, setMode] = useState<'INSTANT' | 'THERAPY'>('INSTANT');

  return (
    <div className="relative overflow-hidden">
      {/* Subtle decorative backdrop pill glow */}
      {/* <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full bg-white/50 blur-2xl"
      /> */}

      <div className="relative z-10 bg-white rounded-2xl border border-[#efeeeb] p-4 sm:p-5 space-y-3.5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]">
        {/* Mini Chrome Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <div className="inline-flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#31ce01] animate-pulse" />
            <span className="text-[11px] font-semibold text-[#080331]">
              {mode === 'INSTANT' ? 'Live Lobby' : 'Therapy Calendar'}
            </span>
          </div>

          <div className="inline-flex items-center rounded-full bg-[#f8f3eb] p-0.5 border border-[#efeeeb]">
            <button
              type="button"
              onClick={() => {
                setMode('INSTANT');
                trackMarketingEvent('mockup_tab_change', {
                  mockup: 'bento_lobby_schedule',
                  tab: 'INSTANT',
                });
              }}
              className={`px-3 py-1 rounded-full text-[10px] font-semibold transition cursor-pointer ${
                mode === 'INSTANT'
                  ? 'bg-[#0a3922] text-white shadow-sm'
                  : 'text-[#747679] hover:text-[#080331]'
              }`}
            >
              Talk Now
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('THERAPY');
                trackMarketingEvent('mockup_tab_change', {
                  mockup: 'bento_lobby_schedule',
                  tab: 'THERAPY',
                });
              }}
              className={`px-3 py-1 rounded-full text-[10px] font-semibold transition cursor-pointer ${
                mode === 'THERAPY'
                  ? 'bg-[#4865ff] text-white shadow-sm'
                  : 'text-[#747679] hover:text-[#080331]'
              }`}
            >
              Schedule Session
            </button>
          </div>
        </div>

        {mode === 'INSTANT' ? (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
            <div className="sm:col-span-7 bg-[#f8f3eb] rounded-2xl p-3.5 border border-[#efeeeb] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17]">
                  Triage Cleared • Queue Active
                </span>
                <span className="font-mono text-[10px] bg-[#e1f4df] text-[#0f3e17] px-2 py-0.5 rounded-full font-semibold">
                  ~4 min wait
                </span>
              </div>
              <p className="font-serif text-base text-[#080331] font-normal leading-snug">
                Uncomplicated fever, malaria symptoms, UTIs &amp; skin rashes
              </p>
              <div className="flex items-center gap-2 pt-1 text-[10px] text-[#5a5c63]">
                <span className="inline-flex -space-x-1.5">
                  <span className="w-5 h-5 rounded-full bg-[#0a3922] text-white text-[9px] font-semibold flex items-center justify-center ring-2 ring-[#f8f3eb]">
                    Dr
                  </span>
                  <span className="w-5 h-5 rounded-full bg-[#4865ff] text-white text-[9px] font-semibold flex items-center justify-center ring-2 ring-[#f8f3eb]">
                    MD
                  </span>
                  <span className="w-5 h-5 rounded-full bg-[#ff643b] text-white text-[9px] font-semibold flex items-center justify-center ring-2 ring-[#f8f3eb]">
                    GP
                  </span>
                </span>
                <span>MDCN-vetted Doctors online now</span>
              </div>
            </div>

            <div className="sm:col-span-5 bg-[#e1f4df]/65 rounded-2xl p-3.5 border border-[#b1dbb8] flex flex-col justify-between gap-2 transition-transform duration-500 delay-75 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5">
              <div className="space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17] block">
                  Safety Gate
                </span>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#080331]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0f3e17] shrink-0" />
                  8/8 Red flags clear
                </div>
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono text-[#0f3e17] bg-white/85 rounded-xl px-2.5 py-1.5 border border-[#b1dbb8]">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Instant Lobby
                </span>
                {/* <span className="font-bold">₦10k</span> */}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
            <div className="sm:col-span-7 bg-[#ebf0f8]/70 rounded-2xl p-3.5 border border-[#4865ff]/20 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#4865ff]">
                  Dr. Amaka O. • Psychiatrist
                </span>
                <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded-full text-[#080331] border border-[#efeeeb]">
                  45 min
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[10px] font-medium">
                {['Tue 10:00', 'Wed 14:30', 'Thu 11:00'].map((slot, idx) => (
                  <span
                    key={slot}
                    className={`px-2 py-1.5 rounded-lg text-center border ${
                      idx === 1
                        ? 'bg-[#4865ff] text-white border-[#4865ff] font-semibold'
                        : 'bg-white text-[#080331] border-[#efeeeb]'
                    }`}
                  >
                    {slot}
                  </span>
                ))}
              </div>
              <span className="text-[10px] text-[#5a5c63] block">
                Mandatory calendar booking for Psychiatrists, Counsellors &amp; Psychologists.
              </span>
            </div>

            <div className="sm:col-span-5 bg-white rounded-2xl p-3.5 border border-[#efeeeb] flex flex-col justify-between gap-2 transition-transform duration-500 delay-75 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5">
              <div className="space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#747679] block">
                  Reminders
                </span>
                <p className="text-[11px] font-semibold text-[#080331] leading-snug">
                  45m email + push alerts session reminders.
                </p>
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono text-[#4865ff] bg-[#ebf0f8] rounded-xl px-2.5 py-1.5">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Therapy
                </span>
                {/* <span className="font-bold">₦15k</span> */}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Embedded OhMD-style Product Mockup 2:
 * Derived directly from PatientCareMockup.tsx ('ROOM' tab)
 */
function ConsultationRoomMockup() {
  const [channel, setChannel] = useState<'VIDEO' | 'AUDIO' | 'CHAT'>('VIDEO');

  return (
    <div className="relative rounded-xl bg-[#080331] text-white p-4 sm:p-5 space-y-3.5 overflow-hidden shadow-[0_12px_28px_rgba(8,3,49,0.16)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-12 -right-8 w-40 h-40 rounded-full bg-[#4865ff]/25 blur-2xl"
      />

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#31ce01]">
          <Video className="w-3.5 h-3.5" /> Encrypted Video / Audio / Chat
        </span>
        <span className="font-mono text-[10px] bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-full font-semibold">
          09:45 left
        </span>
      </div>

      {/* Interactive Network Fallback Toggle */}
      <div className="relative z-10 flex items-center gap-1.5 bg-white/10 p-1 rounded-full">
        {(
          [
            { id: 'VIDEO', label: 'HD Video', Icon: Video },
            { id: 'AUDIO', label: 'Audio', Icon: PhoneCall },
            { id: 'CHAT', label: 'Chat', Icon: MessageSquare },
          ] as const
        ).map((item) => {
          const ModeIcon = item.Icon;
          const active = channel === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setChannel(item.id);
                trackMarketingEvent('mockup_tab_change', {
                  mockup: 'bento_room',
                  tab: item.id,
                });
              }}
              className={`flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-full text-[10px] font-semibold transition cursor-pointer ${
                active ? 'bg-white text-[#080331] shadow-sm' : 'text-white/75 hover:text-white'
              }`}
            >
              <ModeIcon className="w-3 h-3" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="relative z-10 bg-white/10 border border-white/10 rounded-xl p-3.5 space-y-1.5">
        <strong className="block font-serif text-base font-normal text-white leading-snug">
          {channel === 'VIDEO'
            ? '3G Network? Drop cleanly to Audio or Text Chat.'
            : channel === 'AUDIO'
            ? 'Crystal voice fallback keeps low-signal calls live.'
            : 'Encrypted WebSocket chat saves every photo & note.'}
        </strong>
        <p className="text-[11px] text-white/75 leading-relaxed">
          Automatic closing reminders fire at 10m, 5m, and 30s countdown.
        </p>
      </div>

      <div className="relative z-10 flex flex-wrap gap-1.5 text-[10px]">
        <span className="bg-white/15 px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5">
          <Upload className="w-3 h-3 text-[#31ce01]" /> skin-rash-photo.jpg attached
        </span>
        <span className="bg-white/15 px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 transition-transform duration-500 delay-75 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5">
          <MessageSquare className="w-3 h-3 text-[#8ea2ff]" /> Live Chat Synced
        </span>
      </div>
    </div>
  );
}

/**
 * Embedded OhMD-style Product Mockup 3:
 * Derived directly from PatientCareMockup.tsx ('INTAKE' tab)
 */
function BioDataVaultMockup() {
  return (
    <div className="relative space-y-2.5 text-xs overflow-hidden">
      <div className="bg-white rounded-[18px] p-4 border border-[#efeeeb] shadow-[0_8px_22px_rgba(75,68,57,0.07)] space-y-3 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]">
        <div className="flex items-center justify-between gap-2">
          <strong className="font-serif text-base text-[#080331] font-normal">
            Bio-Data Summary
          </strong>
          <span className="font-mono text-[10px] bg-[#f8f3eb] text-[#080331] px-2.5 py-0.5 rounded-full border border-[#efeeeb]">
            PAT-48291
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="bg-[#f8f3eb] rounded-xl p-2.5 border border-[#efeeeb]">
            <span className="text-[10px] text-[#747679] block">Blood Group</span>
            <strong className="text-[#080331] text-[11px]">O Positive (O+)</strong>
          </div>
          <div className="bg-[#f8f3eb] rounded-xl p-2.5 border border-[#efeeeb]">
            <span className="text-[10px] text-[#747679] block">Genotype</span>
            <strong className="text-[#080331] text-[11px]">AA</strong>
          </div>
        </div>

        <div className="flex items-center justify-between text-[10px] bg-[#f8f3eb]/70 rounded-xl px-2.5 py-2 border border-[#efeeeb]">
          <span className="text-[#747679]">Preferred Language(s)</span>
          <strong className="text-[#080331]">English, Yoruba</strong>
        </div>
      </div>

      {/* Floating Allergy Alert Card (staggered hover lift) */}
      <div className="p-3 rounded-2xl bg-[#ffede8] border border-[#ff643b]/35 flex items-start gap-2.5 shadow-[0_6px_16px_rgba(255,100,59,0.08)] transition-transform duration-500 delay-75 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5">
        <AlertTriangle className="w-4 h-4 text-[#ff643b] shrink-0 mt-0.5" />
        <div className="text-[11px] leading-snug">
          <strong className="text-[#080331] block">
            Drug Allergy Flagged Before Consult
          </strong>
          <span className="text-[#5a5c63]">
            Penicillin — <strong className="text-[#ff643b]">Severe / Anaphylaxis</strong>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-[10px]">
        <div className="px-3 py-2 rounded-xl bg-white border border-[#4865ff]/20 transition-transform duration-500 delay-100 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5">
          <strong className="text-[#080331] block">Chronic Condition</strong>
          <span className="text-[#5a5c63]">Mild Asthma (2019)</span>
        </div>
        <div className="px-3 py-2 rounded-xl bg-[#e1f4df] border border-[#b1dbb8] transition-transform duration-500 delay-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5">
          <strong className="text-[#0f3e17] block">Current Medication</strong>
          <span className="text-[#0f3e17]">Salbutamol PRN</span>
        </div>
      </div>
    </div>
  );
}

/**
 * Embedded OhMD-style Product Mockup 4:
 * Derived directly from PatientCareMockup.tsx ('RX' tab)
 */
function EPrescriptionMockup() {
  return (
    <div className="relative overflow-hidden">
      <div className="bg-[#f8f3eb]/50 backdrop-blur-sm rounded-xl p-4 sm:p-6 border border-white shadow-[0_12px_28px_rgba(75,68,57,0.09)] space-y-3.5 text-xs transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]">
        <div className="flex flex-wrap items-start justify-between gap-2 pb-3">
          <div className="space-y-0.5">
            {/* <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17] block">
              Signed Digital E-Prescription PDF
            </span> */}
            <strong className="font-serif text-lg sm:text-xl text-[#080331] font-normal leading-tight block">
              PAT-48291 • Dr. Chidi Sani (MDCN-78320)
            </strong>
          </div>
          <span className="bg-[#e1f4df] text-[#0f3e17] px-3 py-1 rounded-full text-[10px] font-semibold border border-[#b1dbb8] shrink-0 inline-flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Pharmacy Verified
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="bg-white rounded-xl p-3 border border-[#efeeeb] shadow-[0_4px_12px_rgba(75,68,57,0.04)] transition-transform duration-500 delay-75 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5">
            <strong className="text-[#080331] block text-[11px]">
              1. Loratadine 10mg Tablet
            </strong>
            <span className="text-[#747679] text-[10px]">
              1 tab Once Daily (OD) • 7 Days
            </span>
          </div>
          <div className="bg-white rounded-xl p-3 border border-[#efeeeb] shadow-[0_4px_12px_rgba(75,68,57,0.04)] transition-transform duration-500 delay-100 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5">
            <strong className="text-[#080331] block text-[11px]">
              2. Hydrocortisone 1% Cream
            </strong>
            <span className="text-[#747679] text-[10px]">
              Apply thinly Twice Daily (BD) • 5 Days
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 bg-white/85 rounded-xl px-3 py-2 border border-[#b1dbb8]/70 text-[10px] text-[#0f3e17]">
          <span className="inline-flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span>
              Lookup ID <span className="font-mono font-bold">PAT-48291</span> on{' '}
              <span className="font-mono">partner.mangahealthcare.com</span>
            </span>
          </span>
          <span className="font-semibold uppercase tracking-wider text-[9px] text-[#0a3922]">
            NDPR Logged
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * OhMD-Inspired Asymmetric Bento Feature Grid
 * Models OhMD's "Fewer operating costs. More appointment revenue" section structure:
 * each bento card pairs clean editorial copy & CTA with an embedded, animated UI mockup.
 */
export function OhMdPatientBentoGrid() {
  const [inView, setInView] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(media.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    media.addEventListener?.('change', onChange);
    return () => media.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const revealClass = (delayMs: number) => ({
    style: {
      transitionDelay: inView || reducedMotion ? `${delayMs}ms` : '0ms',
    },
    className:
      inView || reducedMotion
        ? 'opacity-100 translate-y-0'
        : 'opacity-0 translate-y-6',
  });

  return (
    <section
      ref={sectionRef}
      className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 w-full py-6 sm:py-10 space-y-8 lg:space-y-12 xl:space-y-16"
    >
      {/* OhMD-Inspired Section Header */}
      <div
        style={{ transitionDelay: '0ms' }}
        className={`max-w-4xl space-y-3 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          inView || reducedMotion ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
        }`}
      >
        {/* <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1 rounded-full border border-[#b1dbb8]">
          DESIGNED AROUND REAL NIGERIAN CARE
        </span> */}
        <h2 className="font-serif text-3xl sm:text-4xl lg:text-[46px] text-[#080331] font-normal tracking-[-0.03em] leading-[1.08]">
          Built for 3G networks, ongoing conditions, and local pharmacy handoff.
        </h2>
        {/* <p className="text-sm sm:text-[15px] text-[#646568] max-w-2xl leading-relaxed">
          Every workflow inside the Patient Portal—from queue triage and low-bandwidth rooms to your allergy vault and signed e-prescriptions—lives inside one calm browser experience.
        </p> */}
      </div>

      {/* Asymmetric 2-Row OhMD Bento Grid with Embedded Mockup Illustrations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-2 lg:gap-4">
        {/* ROW 1 — CARD 1 (Wide 7 cols): Instant Lobby vs Scheduled Therapy */}
        <article
          {...revealClass(60)}
          className={`group lg:col-span-7 bg-[#f5f5f5] rounded-xl p-3.5 sm:p-6 border border-[#747679]/15 hover:bg-[#bfbfbf]/15 flex flex-col justify-between gap-6 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            revealClass(60).className
          }`}
        >
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              {/* <div className="w-10 h-10 text-[#222326] rounded-xl bg-white flex items-center justify-center">
                <Calendar className="w-5 h-5" />
              </div> */}
              {/* <span className="text-[10px] font-semibold uppercase tracking-[0.08em] bg-white text-[#0f3e17] px-3 py-1 rounded-full border border-[#b1dbb8]">
                Instant Queue or Calendar
              </span> */}
            </div>
            <h3 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal tracking-[-0.025em] leading-[1.12]">
              Instant Queue or Scheduled Sessions
            </h3>
            <p className="text-xs sm:text-sm text-[#6e7072] leading-relaxed max-w-xl">
              Join the live waiting queue for uncomplicated symptoms, fever, UTIs, etc., or schedule a session with a Clinician.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <TrackedLink
              href="/auth?flow=signup&intent=instant"
              eventName="begin_onboarding"
              eventProps={{ surface: 'marketing', intent: 'instant', placement: 'bento_1' }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-white bg-[#ff643b] px-5 py-2.5 rounded-full hover:bg-brightness-110 transition"
            >
              Get Started <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </TrackedLink>
            {/* <TrackedLink
              href="/auth?flow=signup&intent=schedule"
              eventName="begin_onboarding"
              eventProps={{ surface: 'marketing', intent: 'schedule', placement: 'bento_1' }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0f3e17] px-3 py-2 hover:underline"
            >
              <Calendar className="w-3.5 h-3.5" /> Browse Therapy Calendars
            </TrackedLink> */}
          </div>

          <LobbyVsScheduleMockup />
        </article>

        {/* ROW 1 — CARD 2 (5 cols): Low-Bandwidth 3G Resilience + ROOM Mockup */}
        <article
          {...revealClass(140)}
          className={`group lg:col-span-5 bg-[#f5f5f5] rounded-xl p-3.5 sm:p-6 border border-[#747679]/15 hover:bg-[#bfbfbf]/15 flex flex-col justify-between gap-6 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            revealClass(140).className
          }`}
        >
          <div className="space-y-3">
            <ConsultationRoomMockup />
            <div className="flex items-center justify-between gap-3">
              {/* <div className="w-10 h-10 rounded-xl bg-white text-[#ff643b] flex items-center justify-center">
                <Wifi className="w-5 h-5" />
              </div> */}
              {/* <span className="text-[10px] font-semibold uppercase tracking-[0.08em] bg-[#f8f3eb] text-[#080331] px-3 py-1 rounded-full">
                3G / 4G Ready
              </span> */}
            </div>
            <h3 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal tracking-[-0.02em] leading-[1.15]">
              Low-Bandwidth 3G Resilience
            </h3>
            <p className="text-xs sm:text-sm text-[#6e7072] leading-relaxed">
              Weak signal never ends your visit. Switch cleanly between HD Video, Audio, and encrypted Text Chat while uploading rash or lab-slip photos.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#080331]">
            {/* <MessageSquare className="w-4 h-4 text-[#0f3e17]" /> */}
            <span>Works cleanly across Nigerian 3G / 4G</span>
          </div>
        </article>

        {/* ROW 2 — CARD 3 (5 cols): Portable Medical Bio-Data Vault + INTAKE Mockup */}
        <article
          {...revealClass(200)}
          className={`group lg:col-span-5 bg-[#f5f5f5] rounded-xl p-3.5 sm:p-6 border border-[#747679]/15 hover:bg-[#bfbfbf]/15 flex flex-col justify-between gap-6 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            revealClass(200).className
          }`}
        >
          <div className="space-y-4.5">
            <div className="flex items-center justify-between gap-3">
              {/* <div className="w-10 h-10 rounded-xl bg-white text-[#4865ff] flex items-center justify-center">
                <HeartPulse className="w-5 h-5" />
              </div> */}
              {/* <span className="text-[10px] font-semibold uppercase tracking-[0.08em] bg-white text-[#4865ff] px-3 py-1 rounded-full">
                Pre-Loaded EHR
              </span> */}
            </div>
            <h3 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal tracking-[-0.02em] leading-[1.15]">
              Portable Medical Bio-Data Vault
            </h3>
            <p className="text-xs sm:text-sm text-[#6e7072] leading-relaxed">
              Keep your blood group, genotype (AA/AS/SS/AC), categorized Drug/Food allergies, active medications, and surgical history accurate so every clinician starts informed.
            </p>

            <BioDataVaultMockup />
          </div>
        </article>

        {/* ROW 2 — CARD 4 (Wide 7 cols): Instant Pharmacy, Lab & Referral Fulfillment + RX Mockup */}
        <article
          {...revealClass(260)}
          className={`group lg:col-span-7 bg-[#f5f5f5] rounded-xl p-3.5 sm:p-6 border border-[#747679]/15 hover:bg-[#bfbfbf]/15 flex flex-col justify-between gap-6 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            revealClass(260).className
          }`}
        >
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              {/* <div className="w-10 h-10 rounded-xl bg-white text-[#0a3922] flex items-center justify-center">
                <FlaskConical className="w-5 h-5" />
              </div> */}
              {/* <span className="font-mono text-[11px] font-bold bg-white text-[#080331] px-3 py-1 rounded-full border border-[#0f3e17]/10">
                PAT-XXXX
              </span> */}
            </div>
            <h3 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal tracking-[-0.025em] leading-[1.12]">
              Instant Pharmacy, Lab &amp; Referral Fulfillment via Patient ID
            </h3>
            <p className="text-xs sm:text-sm text-[#6e7072] leading-relaxed">
              After your session, download your structured SOAP summary and signed PDF E-Prescription or give your <span className="font-mono font-semibold">PAT-XXXX</span> ID at any accredited community pharmacy, lab, or referral clinic.
            </p>
          </div>

          <div>
            <PortalLink
              portal="partner"
              path="/"
              className="text-xs font-semibold tracking-wider text-[#ff643b] hover:underline inline-flex items-center gap-1.5"
            >
              <span>See how partner verification works</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
            </PortalLink>
          </div>

          <EPrescriptionMockup />
        </article>
      </div>
    </section>
  );
}
