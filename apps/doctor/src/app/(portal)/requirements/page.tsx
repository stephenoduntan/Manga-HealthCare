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
      title: 'General Practitioners (MDCN)',
      bg: 'bg-white border-[#efeeeb]',
      badge: 'Instant Lobby + Scheduled',
      bullets: [
        'Valid current MDCN Practicing License Number & folio upload.',
        'Primary medical degree (MBBS / MBChB) certificate details.',
        'Nigerian NUBAN bank account verified for biweekly payouts.',
      ],
    },
    {
      title: 'Psychiatrists (MDCN)',
      bg: 'bg-[#ebf0f8] border-[#4865ff]/25',
      badge: 'Protected 45m Slots Only',
      bullets: [
        'Valid current MDCN Practicing License + Psychiatry Fellowship credentials.',
        'Protected weekly calendar schedule (instant lobby disabled for therapy/psych care).',
        'Structured NDPR confidentiality commitment.',
      ],
    },
    {
      title: 'Counsellors (CPCN / CASSON)',
      bg: 'bg-[#e1f4df] border-[#b1dbb8]',
      badge: 'Protected 45m Slots Only',
      bullets: [
        'Valid CPCN or CASSON certification & registration number.',
        'Counselling degree & practice background upload.',
        'Dedicated weekly calendar availability windows.',
      ],
    },
    {
      title: 'Clinical Psychologists (NACP / NPA)',
      bg: 'bg-[#f8f3eb] border-[#e3ddd2]',
      badge: 'Protected 45m Slots Only',
      bullets: [
        'Valid NACP or NPA license / practicing registration.',
        'Clinical psychology postgraduate qualification details.',
        'Private, confidential workspace with stable audio/video connectivity.',
      ],
    },
  ];

  const onboardingSteps = [
    {
      step: '01',
      title: 'Profession & Regulatory License',
      desc: 'Select your clinical track—automatically maps MDCN, CPCN/CASSON, or NACP/NPA certificate upload fields.',
    },
    {
      step: '02',
      title: 'Degrees, Languages & Platform Rates',
      desc: 'Add academic qualifications, spoken Nigerian languages, and review Admin-governed consultation fees.',
    },
    {
      step: '03',
      title: 'Weekly Availability & Slot Duration',
      desc: 'Set shared or per-day Start/End hours with 25–30m GP or 40–45m therapy slot durations synced to your calendar.',
    },
    {
      step: '04',
      title: 'Nigerian NUBAN Payout Account',
      desc: 'Choose your bank and verify account holder name via instant Paystack NUBAN lookup.',
    },
    {
      step: '05',
      title: 'NDPR & Telemedicine Consent',
      desc: 'Confirm clinical governance rules and submit for Admin Compliance vetting when all sections are complete.',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 pt-32 sm:pt-36 pb-24 space-y-20">
      {/* 1. Editorial Hero */}
      <section className="max-w-4xl space-y-5">
        <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1.5 rounded-full border border-[#b1dbb8]">
          CREDENTIALING &amp; VETTING REQUIREMENTS
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] text-[#080331] font-normal leading-[1.05] tracking-[-0.03em]">
          Licensing standards across four verified clinical disciplines.
        </h1>
        <p className="text-base sm:text-lg text-[#5a5c63] leading-relaxed max-w-2xl">
          Save onboarding drafts progressively and return anytime—Admin vetting unlocks live bookings only once every required license and bank detail is verified.
        </p>
      </section>

      {/* 2. 4 Clinical Disciplines Matrix */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs sm:text-sm">
        {tracks.map((track) => (
          <div key={track.title} className={`rounded-[28px] p-7 sm:p-8 border space-y-4 ${track.bg}`}>
            <span className="inline-block text-[10px] font-semibold uppercase tracking-wider bg-white text-[#080331] px-3 py-1 rounded-full border border-[#e6e3dc]">
              {track.badge}
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal">
              {track.title}
            </h2>
            <ul className="space-y-2.5 text-[#222326]/90">
              {track.bullets.map((b) => (
                <li key={b} className="flex gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {/* 3. Progressive 5-Step Onboarding Preview with Authentic Mini-Form */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white rounded-[28px] p-7 sm:p-10 border border-[#efeeeb] shadow-[0_12px_28px_rgba(75,68,57,0.06)] space-y-6">
          <h2 className="font-serif text-3xl text-[#080331] font-normal">
            Inside the 5-section clinician setup
          </h2>
          <div className="space-y-3">
            {onboardingSteps.map((item) => (
              <div
                key={item.step}
                className="flex gap-4 p-4 rounded-2xl bg-[#f8f3eb]/75 border border-[#e7e1d5]"
              >
                <span className="font-mono text-xs font-bold bg-white text-[#0a3922] px-2.5 py-1 rounded-full h-fit border border-[#e3ddd2] shrink-0">
                  {item.step}
                </span>
                <div className="space-y-0.5">
                  <strong className="text-sm text-[#080331] block">{item.title}</strong>
                  <span className="text-xs sm:text-[13px] text-[#5a5c63] leading-relaxed">
                    {item.desc}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#f8f3eb] rounded-[28px] p-6 sm:p-8 border border-[#e3ddd2] space-y-5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17]">
              Verification Field Preview
            </span>
            <span className="font-mono text-[10px] bg-white px-2.5 py-0.5 rounded-full text-[#4865ff] font-bold">
              Step 1 of 5
            </span>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-[#efeeeb] space-y-3.5">
            <div>
              <span className="text-[10px] uppercase font-semibold text-[#747679] block mb-1">
                Active License Identifier
              </span>
              <div className="font-mono text-sm font-bold text-[#080331] bg-[#f8f3eb] border border-[#e3ddd2] rounded-xl px-3.5 py-2.5">
                mdcn_license_number: MDCN-84102
              </div>
            </div>
            <div>
              <span className="text-[10px] uppercase font-semibold text-[#747679] block mb-1">
                Practicing Certificate Upload
              </span>
              <div className="bg-[#e1f4df]/60 border border-[#b1dbb8] rounded-xl px-3.5 py-2.5 flex items-center justify-between text-[#0f3e17] font-semibold">
                <span>mdcn-annual-2026.pdf</span>
                <CheckCircle2 className="w-4 h-4 text-[#0f3e17]" />
              </div>
            </div>
            <div className="pt-1 text-[11px] text-[#5a5c63]">
              Unverified accounts remain shielded from patient search pickers until approved by Manga Compliance.
            </div>
          </div>
        </div>
      </section>

      {/* 4. Dedicated Locum Track (LOC-XXXX) Spotlight */}
      <section
        id="locum-track"
        className="bg-[#0a3922] text-white rounded-[32px] p-8 sm:p-12 space-y-5"
      >
        <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#31ce01]">
          <ShieldCheck className="w-4 h-4" /> Rapid Surge Coverage
        </div>
        <h2 className="font-serif text-3xl sm:text-4xl font-normal text-white">
          Locum Practitioner Verification &amp; Locum ID (LOC-XXXX)
        </h2>
        <p className="text-sm text-[#d2f2e3] leading-relaxed max-w-3xl">
          Approved on-call locum physicians receive an Admin-issued <span className="font-mono font-bold bg-white/10 px-1.5 py-0.5 rounded">LOC-XXXX</span> credential for instant OTP sign-in during peak lobby surges when average wait times approach safety thresholds.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-[#cfe7d3] max-w-2xl">
          <div className="bg-white/10 rounded-xl p-4 flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-[#31ce01] shrink-0" />
            <span>Instant Queue Access + Peak Surge Dispatch</span>
          </div>
          <div className="bg-white/10 rounded-xl p-4 flex items-center gap-2.5">
            <Wallet className="w-4 h-4 text-[#31ce01] shrink-0" />
            <span>Same Biweekly Ledger &amp; +2% Wait Protections</span>
          </div>
        </div>
        <div className="pt-3 flex flex-wrap items-center gap-4">
          <TrackedLink
            href="/auth?mode=apply"
            eventName="begin_onboarding"
            eventProps={{ surface: 'doctor', placement: 'requirements_page' }}
            className="bg-[#4865ff] text-white px-7 py-3.5 rounded-full text-xs sm:text-sm font-semibold uppercase tracking-wider inline-flex items-center gap-2 hover:brightness-110 transition"
          >
            <span>Start Clinician Verification</span>
            <ArrowRight className="w-4 h-4" />
          </TrackedLink>
          <PortalLink
            portal="legal"
            path="/clinician-compliance"
            className="text-xs font-semibold text-[#e1f4df] hover:underline"
          >
            Read Full MDCN Clinician Compliance Policy →
          </PortalLink>
        </div>
      </section>
    </div>
  );
}
