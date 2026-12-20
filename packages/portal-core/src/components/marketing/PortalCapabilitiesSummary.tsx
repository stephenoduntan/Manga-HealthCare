'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileText,
  FlaskConical,
  HeartPulse,
  Lock,
  Radio,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Video,
  Wallet,
} from 'lucide-react';

export type CapabilityPortal = 'patient' | 'doctor' | 'partner' | 'admin';

interface CapabilityItem {
  icon: React.ComponentType<{ className?: string }>;
  badge: string;
  title: string;
  desc: string;
  highlights: string[];
  accentText: string;
  accentBar: string;
  surfaceClass: string;
  iconClass: string;
}

const PORTAL_SUMMARIES: Record<
  CapabilityPortal,
  {
    eyebrow: string;
    heading: string;
    subtitle: string;
    items: CapabilityItem[];
  }
> = {
  patient: {
    eyebrow: 'WHAT WE DO • PATIENT PORTAL',
    heading: 'Everything built in for patients',
    subtitle:
      'From 60-second intake and multi-modal clinical rooms to verified pharmacy-ready prescriptions.',
    items: [
      {
        icon: Stethoscope,
        badge: 'Queue or Calendar',
        title: 'Instant Lobby vs. Scheduled Slots',
        desc: 'Enter the live "Talk to Doctor Now" queue for urgent GP visits, or book calendar slots (mandatory for Psychiatrists, Counsellors & Psychologists).',
        highlights: [
          'Live queue wait estimates synced from Admin Ops',
          '45-min scheduled therapy & specialist sessions',
          'Reschedule or cancel directly from Appointments',
        ],
        accentText: 'text-[#0f3e17]',
        accentBar: 'bg-[#0a3922]',
        surfaceClass: 'bg-[#e1f4df] border-[#b1dbb8]',
        iconClass: 'bg-white text-[#0f3e17]',
      },
      {
        icon: ShieldAlert,
        badge: 'Safety First',
        title: '8-Symptom Emergency Triage Gate',
        desc: 'Mandatory red-flag screening before payment halts acute emergencies at ₦0 and surfaces 112 / 767 ambulance dialers.',
        highlights: [
          'Stops checkout before any fee is collected',
          'State-aware emergency & ambulance line routing',
          'Logged to emergency_redirect_log for safety review',
        ],
        accentText: 'text-[#ff643b]',
        accentBar: 'bg-[#ff643b]',
        surfaceClass: 'bg-[#ffede8] border-[#ff643b]/30',
        iconClass: 'bg-[#ff643b] text-white',
      },
      {
        icon: Video,
        badge: '3G Resilient',
        title: 'Video, Audio, Chat & Photo Uploads',
        desc: 'Consult over browser WebRTC video, switch cleanly to audio or chat on slow networks, and upload skin rash or lab photos.',
        highlights: [
          'Easily accessible on web and mobile',
          'Seamless fallback between HD Video, Audio & Chat',
          '10m, 5m & 30s closing countdown reminders',
        ],
        accentText: 'text-[#4865ff]',
        accentBar: 'bg-[#4865ff]',
        surfaceClass: 'bg-[#ebf0f8] border-[#4865ff]/20',
        iconClass: 'bg-white text-[#4865ff]',
      },
      {
        icon: CreditCard,
        badge: 'Paystack & Flutterwave',
        title: 'Card, Transfer & USSD + Follow-Up Savings',
        desc: 'Pay per consultation in Naira with Card, Bank Transfer, or USSD—plus discounted 14-day follow-up consultation fees.',
        highlights: [
          'No mandatory subscription during Beta',
          'Default secure Paystack modal checkout',
          '50% 14-day follow-up fee prompt after visits',
        ],
        accentText: 'text-[#4865ff]',
        accentBar: 'bg-[#4865ff]',
        surfaceClass: 'bg-white border-[#efeeeb]',
        iconClass: 'bg-[#ebf0f8] text-[#4865ff]',
      },
      {
        icon: FileText,
        badge: 'Verified Care Record',
        title: 'Printable PDF E-Prescriptions',
        desc: 'Download MDCN-signed PDF e-prescriptions linked to your Patient ID (PAT-XXXX) for pharmacy, lab, and referral fulfillment.',
        highlights: [
          'Unique PAT-XXXX ID for zero-friction fulfillment',
          'Prescriber MDCN license displayed on every order',
          'Permanent Health Records timeline & SOAP summary',
        ],
        accentText: 'text-[#0a3922]',
        accentBar: 'bg-[#0a3922]',
        surfaceClass: 'bg-[#b1dbb8]/55 border-[#0f3e17]/15',
        iconClass: 'bg-[#0a3922] text-white',
      },
    ],
  },
  doctor: {
    eyebrow: 'CLINICIAN PORTAL CAPABILITIES',
    heading: 'Inside doctor.mangahealthcare.com for physicians, therapists & locums',
    subtitle:
      'Built for structured Nigerian clinical documentation, pre-triaged consultations, and reliable biweekly payout tracking.',
    items: [
      {
        icon: ShieldCheck,
        badge: 'Credentialing',
        title: 'MDCN / CPCN / NACP Vetting & Locum ID',
        desc: 'Submit practicing licenses for Admin review; vetted surge clinicians receive an Admin-issued Locum ID (LOC-XXXX) for OTP login.',
        highlights: [
          'Supports GP, Psychiatrist, Counsellor & Psychologist',
          'Dedicated distraction-free onboarding setup',
          'Admin-issued LOC-XXXX credentials for surge cover',
        ],
        accentText: 'text-[#0f3e17]',
        accentBar: 'bg-[#0a3922]',
        surfaceClass: 'bg-[#e1f4df] border-[#b1dbb8]',
        iconClass: 'bg-[#0a3922] text-white',
      },
      {
        icon: Calendar,
        badge: 'Availability',
        title: 'Weekly Slots & Live Lobby Claiming',
        desc: 'Configure daily hours, block dates, pause bookings anytime, or claim waiting triage-cleared patients from the live queue.',
        highlights: [
          'Unified weekly schedule & slot duration controls',
          'Instant Pause Consultation toggle in header',
          'Real-time waiting lobby queue synced from Live Ops',
        ],
        accentText: 'text-[#4865ff]',
        accentBar: 'bg-[#4865ff]',
        surfaceClass: 'bg-[#ebf0f8] border-[#4865ff]/20',
        iconClass: 'bg-white text-[#4865ff]',
      },
      {
        icon: HeartPulse,
        badge: 'Intake Context',
        title: 'Pre-Loaded Patient Bio-Data & Allergies',
        desc: 'Review blood group, genotype, drug/food allergies, chronic conditions, and uploaded photos as soon as the session opens.',
        highlights: [
          'Severe drug allergy alerts pinned at the top',
          'Chronic condition & current medication history',
          'Inline clinical photo & lab slip attachments',
        ],
        accentText: 'text-[#ff643b]',
        accentBar: 'bg-[#ff643b]',
        surfaceClass: 'bg-[#ffede8] border-[#ff643b]/30',
        iconClass: 'bg-white text-[#ff643b]',
      },
      {
        icon: ClipboardList,
        badge: 'Structured EHR',
        title: 'SOAP Charting & 1-Click PDF Prescriptions',
        desc: 'Document Chief Complaint, Body of Hx, Assessment, and Plan—then generate signed PDF e-prescriptions, lab orders, and referrals.',
        highlights: [
          'Standardized Chief Complaint, Hx, Assessment & Plan',
          'One-click PDF e-Rx, lab & specialist referrals',
          'Automatic session timestamps & archive reference',
        ],
        accentText: 'text-[#0a3922]',
        accentBar: 'bg-[#0a3922]',
        surfaceClass: 'bg-white border-[#efeeeb]',
        iconClass: 'bg-[#e1f4df] text-[#0f3e17]',
      },
      {
        icon: Wallet,
        badge: '14-Day Cycle',
        title: 'Transparent Biweekly Payout Ledger',
        desc: 'Track every completed, documented consultation automatically from ACCRUED status through biweekly NUBAN settlement.',
        highlights: [
          'Automatic NUBAN bank account name resolution',
          'Clear accrued vs. settled payout status ledger',
          'Platform-configured fee split & bonus visibility',
        ],
        accentText: 'text-[#0a3922]',
        accentBar: 'bg-[#0a3922]',
        surfaceClass: 'bg-[#b1dbb8]/55 border-[#0f3e17]/15',
        iconClass: 'bg-[#0a3922] text-white',
      },
    ],
  },
  partner: {
    eyebrow: 'PARTNER FULFILLMENT CAPABILITIES',
    heading: 'Inside partner.mangahealthcare.com for pharmacies, labs & referral clinics',
    subtitle:
      'Verify authentic digital orders directly in any desktop or counter browser with strict NDPR data minimization.',
    items: [
      {
        icon: SearchCheck,
        badge: 'Zero Bloat',
        title: 'Single-Field Patient ID (PAT-XXXX) Lookup',
        desc: 'Enter a patient’s PAT-XXXX identifier in any web browser—no proprietary POS hardware or EHR integration required.',
        highlights: [
          'Works on any counter tablet, laptop, or desktop',
          'Verification results open in a clean modal drawer',
          'Unverified facilities blocked until Admin approval',
        ],
        accentText: 'text-[#0f3e17]',
        accentBar: 'bg-[#0a3922]',
        surfaceClass: 'bg-[#e1f4df] border-[#b1dbb8]',
        iconClass: 'bg-[#0a3922] text-white',
      },
      {
        icon: FlaskConical,
        badge: 'Facility Scoped',
        title: 'Prescriptions, Lab Requests & Referrals',
        desc: 'Pharmacies view e-prescriptions, labs/radiology view diagnostic orders & upload PDFs, and referral hospitals view continuity summaries.',
        highlights: [
          'Pharmacies dispense & confirm Rx completion',
          'Diagnostic labs & radiology upload signed PDF results',
          'Referral hospitals access full continuity summaries',
        ],
        accentText: 'text-[#4865ff]',
        accentBar: 'bg-[#4865ff]',
        surfaceClass: 'bg-[#ebf0f8] border-[#4865ff]/20',
        iconClass: 'bg-white text-[#4865ff]',
      },
      {
        icon: ShieldCheck,
        badge: 'Prescriber Trust',
        title: 'Verifiable MDCN Doctor & Facility Audit',
        desc: 'Every order displays signing clinician credentials and verified drug/test specs while keeping confidential therapy notes private.',
        highlights: [
          'Eliminates illegible handwriting errors',
          'Shows active MDCN / board credential badge',
          'Therapy & psychotherapy notes remain hidden',
        ],
        accentText: 'text-[#0a3922]',
        accentBar: 'bg-[#0a3922]',
        surfaceClass: 'bg-white border-[#efeeeb]',
        iconClass: 'bg-[#e1f4df] text-[#0f3e17]',
      },
      {
        icon: Lock,
        badge: 'NDPA / NDPR',
        title: 'Consent-Verified audit_log Accountability',
        desc: 'Every Patient ID lookup and dispensation update logs automatically to immutable compliance trails protecting both patient and facility.',
        highlights: [
          'Full timestamped record of every lookup event',
          'Facility type locked once Admin-verified',
          'Built for PCN / MLSCN / HEFAMAA governance',
        ],
        accentText: 'text-[#080331]',
        accentBar: 'bg-[#080331]',
        surfaceClass: 'bg-[#b6ced5]/40 border-[#b6ced5]',
        iconClass: 'bg-[#080331] text-white',
      },
    ],
  },
  admin: {
    eyebrow: 'ADMIN & CLINICAL OPS BACK OFFICE',
    heading: 'What admin.mangahealthcare.com orchestrates in real time',
    subtitle:
      'Invite-only RBAC command center safeguarding clinical safety, practitioner vetting, live lobby capacity, and financial reconciliation.',
    items: [
      {
        icon: Radio,
        badge: 'Live Operations',
        title: 'Consultation Queue & Urgent Locum Dispatch',
        desc: 'Monitor active waiting room length, average lobby wait times, and surge thresholds to deploy vetted Locum doctors quickly.',
        highlights: [
          'Real-time waiting room queue & wait duration',
          'Urgent Locum surge dispatch alerts',
          'Live platform activity stream',
        ],
        accentText: 'text-[#0f3e17]',
        accentBar: 'bg-[#0a3922]',
        surfaceClass: 'bg-[#e1f4df] border-[#b1dbb8]',
        iconClass: 'bg-[#0a3922] text-white',
      },
      {
        icon: ShieldCheck,
        badge: 'Vetting & Onboarding',
        title: 'MDCN, CPCN/NACP & Partner Facility Approval',
        desc: 'Verify clinician licenses, issue LOC-XXXX credentials, approve PCN/MLSCN/HEFAMAA partner docs, or communicate document feedback.',
        highlights: [
          'Credential inspection & direct email feedback',
          'Direct user onboarding with auto Public IDs',
          'Granular Admin Team RBAC management',
        ],
        accentText: 'text-[#4865ff]',
        accentBar: 'bg-[#4865ff]',
        surfaceClass: 'bg-[#ebf0f8] border-[#4865ff]/20',
        iconClass: 'bg-white text-[#4865ff]',
      },
      {
        icon: Activity,
        badge: 'Safety Compliance',
        title: 'Emergency-Redirect & NDPR Audit Logs',
        desc: 'Inspect triggered emergency_redirect_log safety halts, ambulance routing compliance, and immutable Patient ID access trails.',
        highlights: [
          'State emergency & ambulance line directory',
          'Full emergency triage redirect audit trail',
          'Immutable NDPR record access logging',
        ],
        accentText: 'text-[#ff643b]',
        accentBar: 'bg-[#ff643b]',
        surfaceClass: 'bg-[#ffede8] border-[#ff643b]/30',
        iconClass: 'bg-[#ff643b] text-white',
      },
      {
        icon: BarChart3,
        badge: 'Finance & Disputes',
        title: 'Disputes, Bookings & Revenue Analytics',
        desc: 'Resolve appointment no-shows and billing disputes, configure platform consultation fees & splits, and audit payout settlements.',
        highlights: [
          'Centralized consultation fee & split configuration',
          'No-show refund & penalty enforcement ledger',
          'Support tickets & broadcast announcements',
        ],
        accentText: 'text-[#080331]',
        accentBar: 'bg-[#080331]',
        surfaceClass: 'bg-white border-[#efeeeb]',
        iconClass: 'bg-[#080331] text-white',
      },
    ],
  },
};

const AUTO_CYCLE_MS = 5500;

export function PortalCapabilitiesSummary({
  portal,
  compact = false,
}: {
  portal: CapabilityPortal;
  compact?: boolean;
}) {
  const config = PORTAL_SUMMARIES[portal];
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [progressKey, setProgressKey] = useState(0);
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
    if (compact) return;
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
      { threshold: 0.14 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [compact]);

  useEffect(() => {
    if (compact || !inView || isPaused || reducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % config.items.length);
      setProgressKey((prev) => prev + 1);
    }, AUTO_CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [compact, inView, isPaused, reducedMotion, config.items.length]);

  const handleSelect = (idx: number) => {
    setActiveIndex(idx);
    setProgressKey((prev) => prev + 1);
  };

  if (compact) {
    return (
      <section
        aria-label={`${portal} portal capabilities summary`}
        className="bg-white rounded-3xl p-5 sm:p-6 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-4"
      >
        <div className="space-y-1">
          {/* <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] block">
            {config.eyebrow}
          </span> */}
          <h2 className="font-serif text-xl sm:text-2xl text-[#080331] font-normal leading-snug">
            {config.heading}
          </h2>
          <p className="text-xs text-[#747679] leading-relaxed">{config.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {config.items.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className={`rounded-2xl p-4 border ${item.surfaceClass} space-y-1.5`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${item.iconClass}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#080331]/75 bg-white/80 px-2.5 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                </div>
                <h3 className="font-serif text-base text-[#080331] font-normal leading-snug">
                  {item.title}
                </h3>
                <p className="text-[11px] text-[#222326]/80 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  const activeItem = config.items[activeIndex] ?? config.items[0];
  if (!activeItem) return null;
  const ActiveIcon = activeItem.icon;
  const activeStepNumber = String(activeIndex + 1).padStart(2, '0');

  return (
    <section
      ref={sectionRef}
      aria-label={`${portal} portal capabilities summary`}
      className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 w-full py-6 sm:py-10"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <style>{`
        @keyframes manga-cap-progress {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
      `}</style>

      <div className="flex flex-col gap-10 lg:gap-14 w-full">
        {/* Left Column — Sticky Editorial Intro & Synchronized Active Stage (Begun "What we do") */}
        <div
          className={`lg:col-span-5 lg:top-28 space-y-6 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            inView || reducedMotion ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
          }`}
        >
          <div className="space-y-3 flex flex-col sm:flex-row justify-between items-end gap-4">
            {/* <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0f3e17]">
              <span className="w-2 h-2 rounded-full bg-[#31ce01]" aria-hidden="true" />
              {config.eyebrow}
            </span> */}
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] text-[#080331] font-normal tracking-[-0.03em] leading-[1.08] max-w-lg p-0">
              {config.heading}
            </h2>
            <p className="text-sm sm:text-[15px] text-[#747679] leading-relaxed max-w-md">
              {config.subtitle}
            </p>
          </div>

          {/* Synchronized Active Stage Card (Desktop) */}
          <div
            key={`${portal}-${activeIndex}`}
            className={`hidden relative overflow-hidden rounded-[28px] border p-7 shadow-[0_14px_34px_rgba(75,68,57,0.07)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${activeItem.surfaceClass}`}
          >
            {/* Large subtle editorial index watermark */}
            <span
              aria-hidden="true"
              className="pointer-events-none select-none font-serif font-normal text-[112px] leading-none tracking-[-0.05em] text-[#080331]/[0.06] absolute -top-3 right-4"
            >
              {activeStepNumber}
            </span>

            <div className="relative z-10 space-y-5">
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-[0_6px_14px_rgba(75,68,57,0.08)] ${activeItem.iconClass}`}
                >
                  <ActiveIcon className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#080331]/80 bg-white/85 px-3 py-1 rounded-full border border-white/60">
                  {activeItem.badge}
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="font-serif text-[26px] text-[#080331] font-normal tracking-[-0.02em] leading-[1.16]">
                  {activeItem.title}
                </h3>
                <p className="text-xs sm:text-[13px] text-[#222326]/80 leading-relaxed">
                  {activeItem.desc}
                </p>
              </div>

              <ul className="space-y-2 pt-3 border-t border-[#080331]/10">
                {activeItem.highlights.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2.5 text-xs text-[#080331]/85 leading-snug"
                  >
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 mt-0.5 ${activeItem.accentText}`}
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="flex items-center justify-between pt-1 text-[11px] font-mono text-[#080331]/55">
                <span>
                  STEP {activeStepNumber} / {String(config.items.length).padStart(2, '0')}
                </span>
                <span className="inline-flex items-center gap-1">
                  {config.items.map((_, dotIdx) => (
                    <span
                      key={dotIdx}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        dotIdx === activeIndex
                          ? `w-5 ${activeItem.accentBar}`
                          : 'w-1.5 bg-[#080331]/20'
                      }`}
                    />
                  ))}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column — Begun-Style Numbered Interactive Hairline Item List */}
        <div
          role="tablist"
          aria-label={`${portal} capabilities list`}
          className="lg:col-span-7 border-b border-[#080331]/12"
        >
          {config.items.map((item, idx) => {
            const Icon = item.icon;
            const isActive = idx === activeIndex;
            const stepNum = String(idx + 1).padStart(2, '0');

            return (
              <div
                key={item.title}
                style={{
                  transitionDelay: inView || reducedMotion ? `${idx * 75}ms` : '0ms',
                }}
                className={`relative border-t border-[#080331]/12 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  inView || reducedMotion
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 translate-y-4'
                }`}
              >
                {/* Animated active top hairline progress bar */}
                <span
                  aria-hidden="true"
                  className={`absolute top-[-1px] left-0 right-0 h-[2px] origin-left overflow-hidden pointer-events-none transition-opacity duration-300 ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  <span
                    key={isActive ? `bar-${progressKey}-${isPaused ? 'p' : 'r'}` : `idle-${idx}`}
                    className={`block w-full h-full ${item.accentBar}`}
                    style={
                      isActive && !reducedMotion && inView && !isPaused
                        ? {
                            animation: `manga-cap-progress ${AUTO_CYCLE_MS}ms linear forwards`,
                          }
                        : {
                            transform: isActive ? 'scaleX(1)' : 'scaleX(0)',
                          }
                    }
                  />
                </span>

                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelect(idx)}
                  onMouseEnter={() => handleSelect(idx)}
                  onFocus={() => handleSelect(idx)}
                  className={`w-full text-left py-6 sm:py-7 px-2 sm:px-4 -mx-0 transition-colors duration-300 rounded-xl cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4865ff]/40 ${
                    isActive ? 'bg-white/55' : 'hover:bg-white/30'
                  }`}
                >
                  <div className="flex items-start sm:items-center justify-between gap-4">
                    <div className="flex items-baseline gap-4 sm:gap-6 min-w-0">
                      {/* <span
                        className={`font-mono text-xs sm:text-sm tabular-nums tracking-wider shrink-0 transition-colors duration-300 ${
                          isActive
                            ? `${item.accentText} font-semibold`
                            : 'text-[#747679]/75'
                        }`}
                      >
                        {stepNum}
                      </span> */}

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3
                            className={`font-serif font-normal text-2xl sm:text-[28px] tracking-[-0.025em] leading-[1.15] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                              isActive
                                ? 'text-[#080331] translate-x-1'
                                : 'text-[#080331]/65 group-hover:text-[#080331]'
                            }`}
                          >
                            {item.title}
                          </h3>
                        </div>
                        {/* <span
                          className={`inline-block text-[10px] font-semibold uppercase tracking-[0.08em] px-2.5 py-0.5 rounded-full transition-colors duration-300 ${
                            isActive
                              ? `${item.surfaceClass} border ${item.accentText}`
                              : 'bg-[#efeeeb]/80 text-[#747679]'
                          }`}
                        >
                          {item.badge}
                        </span> */}
                      </div>
                    </div>

                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isActive
                          ? `${item.iconClass} border-transparent scale-105 shadow-[0_6px_14px_rgba(75,68,57,0.1)]`
                          : 'bg-white/70 border-[#efeeeb] text-[#747679]'
                      }`}
                    >
                      {isActive ? (
                        <ArrowUpRight className="w-4 h-4 transition-transform duration-300 translate-x-[1px] -translate-y-[1px]" />
                      ) : (
                        <Icon className="w-4 h-4" />
                      )}
                    </div>
                  </div>

                  {/* Smooth CSS grid-template-rows reveal */}
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="pt-4 pl-2 pr-2 space-y-3">
                        <p className="text-xs sm:text-sm text-[#222326]/80 leading-relaxed max-w-xl">
                          {item.desc}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {item.highlights.map((point) => (
                            <span
                              key={point}
                              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#080331]/85 bg-white px-3 py-1.5 rounded-full border border-[#efeeeb] shadow-[0_2px_6px_rgba(75,68,57,0.04)]"
                            >
                              <CheckCircle2
                                className={`w-3.5 h-3.5 shrink-0 ${item.accentText}`}
                              />
                              {point}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
