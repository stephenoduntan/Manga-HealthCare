import React from 'react';
import { ArrowRight, CheckCircle2, Clock, ShieldCheck, Wallet } from 'lucide-react';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';
import { PortalLink } from '@manga/portal-core/components/ecosystem/PortalLink';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata = buildMarketingMetadata({
  surface: 'doctor',
  path: '/requirements',
  title: 'Clinician Credential & Locum Requirements — Manga Healthcare',
  description:
    'Onboarding checklist for General Practitioners (MDCN), Psychiatrists (MDCN), Counsellors (CPCN/CASSON), Clinical Psychologists (NACP/NPA), and LOC-XXXX Locum tracks.',
});

export default function DoctorRequirementsPage() {
  const tracks = [
    {
      title: '1. General Practitioners (MDCN)',
      bg: 'bg-white border-[#efeeeb]',
      badge: 'Instant Lobby + Scheduled',
      bullets: [
        'Valid current MDCN Practicing License Number & folio upload.',
        'Primary medical degree (MBBS / MBChB) certificate details.',
        'Nigerian NUBAN bank account verified for biweekly payouts.',
      ],
    },
    {
      title: '2. Psychiatrists (MDCN)',
      bg: 'bg-[#ebf0f8] border-[#4865ff]/25',
      badge: 'Protected 45m Slots Only',
      bullets: [
        'Valid current MDCN Practicing License + Psychiatry Fellowship credentials.',
        'Protected weekly calendar schedule (instant lobby disabled for therapy/psych care).',
        'Structured NDPR confidentiality commitment.',
      ],
    },
    {
      title: '3. Counsellors (CPCN / CASSON)',
      bg: 'bg-[#e1f4df] border-[#b1dbb8]',
      badge: 'Protected 45m Slots Only',
      bullets: [
        'Valid CPCN or CASSON certification & registration number.',
        'Counselling degree & practice background upload.',
        'Dedicated weekly calendar availability windows.',
      ],
    },
    {
      title: '4. Clinical Psychologists (NACP / NPA)',
      bg: 'bg-white border-[#efeeeb]',
      badge: 'Protected 45m Slots Only',
      bullets: [
        'Valid NACP or NPA license / practicing registration.',
        'Clinical psychology postgraduate qualification details.',
        'Private, confidential workspace with stable audio/video connectivity.',
      ],
    },
  ];

  const onboardingSteps = [
    'Step 1 — Profession & Regulatory License: Select clinical field (auto-maps MDCN, CPCN/CASSON, or NACP/NPA certificate upload).',
    'Step 2 — Medical Degrees & Platform Fees: Enter qualifications, languages spoken, and review Admin-governed consultation rates.',
    'Step 3 — Weekly Availability & Slot Duration: Configure Start/End shift times globally or per weekday with 25–30m or 40–45m durations.',
    'Step 4 — Nigerian NUBAN Payout Account: Select Nigerian bank and verify account holder name via instant Paystack lookup.',
    'Step 5 — Clinician NDPR & Telemedicine Consent: Review governance rules and submit for Admin Operations vetting.',
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 py-12 space-y-12">
      <div className="space-y-3 max-w-3xl">
        <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1 rounded-full border border-[#b1dbb8]">
          CREDENTIALING &amp; ONBOARDING REQUIREMENTS
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#080331] font-normal leading-tight">
          Licensing &amp; onboarding tracks across 4 verified clinical disciplines.
        </h1>
        <p className="text-sm sm:text-base text-[#747679] leading-relaxed">
          Save onboarding progress anytime and return later—final submission unlocks once all five required sections are complete so Ops can verify your license swiftly.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs sm:text-sm">
        {tracks.map((track) => (
          <div key={track.title} className={`rounded-3xl p-7 border space-y-3 ${track.bg}`}>
            <span className="inline-block text-[10px] font-semibold uppercase tracking-wider bg-[#f8f3eb] text-[#080331] px-3 py-1 rounded-full">
              {track.badge}
            </span>
            <h2 className="font-serif text-2xl text-[#080331] font-normal">{track.title}</h2>
            <ul className="space-y-2 text-[#222326]">
              {track.bullets.map((b) => (
                <li key={b} className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Dedicated 5-Section Onboarding Overview */}
      <div className="bg-white rounded-[28px] p-7 sm:p-9 border border-[#efeeeb] space-y-5">
        <h2 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal">
          Inside the 5-Section Clinician Onboarding Setup
        </h2>
        <div className="space-y-3 text-xs sm:text-sm">
          {onboardingSteps.map((step) => (
            <div key={step} className="p-4 rounded-2xl bg-[#f8f3eb] text-[#222326]">
              {step}
            </div>
          ))}
        </div>
      </div>

      {/* Locum Track */}
      <div
        id="locum-track"
        className="bg-[#0a3922] text-white rounded-[28px] p-7 sm:p-10 space-y-4"
      >
        <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#31ce01]">
          <ShieldCheck className="w-4 h-4" /> Rapid Surge Coverage
        </div>
        <h2 className="font-serif text-3xl font-normal text-white">
          Locum Practitioner Verification &amp; Locum ID (LOC-XXXX)
        </h2>
        <p className="text-xs sm:text-sm text-[#d2f2e3] leading-relaxed max-w-3xl">
          Approved on-call locums receive an Admin-issued <span className="font-mono font-bold">LOC-XXXX</span> credential for instant OTP sign-in during peak lobby surges (when waiting times exceed clinical safety thresholds). Unverified accounts remain blocked from claiming patients or appearing in patient booking pickers until cleared.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-[#cfe7d3]">
          <div className="bg-white/10 rounded-xl p-3.5 flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#31ce01] shrink-0" />
            <span>Instant Queue Access + Peak Surge Dispatch</span>
          </div>
          <div className="bg-white/10 rounded-xl p-3.5 flex items-center gap-2">
            <Wallet className="w-4 h-4 text-[#31ce01] shrink-0" />
            <span>Same Biweekly Ledger &amp; Attendance Protections</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <TrackedLink
          href="/auth?mode=apply"
          eventName="begin_onboarding"
          eventProps={{ surface: 'doctor', placement: 'requirements_page' }}
          className="bg-[#4865ff] text-white px-8 py-4 rounded-full text-xs sm:text-sm font-semibold uppercase tracking-wider inline-flex items-center gap-2 hover:brightness-110 transition"
        >
          <span>Start Clinician Verification</span>
          <ArrowRight className="w-4 h-4" />
        </TrackedLink>
        <PortalLink
          portal="legal"
          path="/clinician-compliance"
          className="text-xs font-semibold text-[#4865ff] hover:underline"
        >
          Read Full MDCN Clinician Compliance Policy →
        </PortalLink>
      </div>
    </div>
  );
}
