import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Calendar,
  ClipboardList,
  HeartPulse,
  Pill,
  Video,
  Wallet,
} from 'lucide-react';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';

export const metadata = buildMarketingMetadata({
  surface: 'doctor',
  path: '/features',
  title: 'Clinician EHR & Consultation Features — Manga Healthcare',
  description:
    'Split-screen SOAP EHR, pinned allergy alerts, multi-modal Video/Audio/Chat, 1-click PDF E-Prescriptions, weekly slot calendars, and biweekly NUBAN payout ledger.',
});

export default function DoctorFeaturesPage() {
  const items = [
    {
      slug: 'patient-intake-snapshot',
      icon: HeartPulse,
      badge: 'Pre-Session Context',
      title: 'Pre-Session Patient Intake & Allergy Snapshot',
      desc: 'Automatic severe allergy flags, blood group, genotype, existing conditions, current medications, and language preferences surfaced before the call connects.',
    },
    {
      slug: 'availability-and-live-queue',
      icon: Calendar,
      badge: 'Schedule & Queue Sync',
      title: 'Weekly Availability Slots & Live Queue Claiming',
      desc: 'Configure daily Start/End hours, 25–30m or 40–45m slot durations, block off dates anytime, toggle Pause Consultation, or claim waiting Instant Lobby GPs.',
    },
    {
      slug: 'multi-modal-clinical-room',
      icon: Video,
      badge: 'Automated Timers',
      title: 'Multi-Modal Consultation Room & Attendance Logging',
      desc: 'Video, Audio, and low-bandwidth Text Chat with exact slot-time locks, auto-logged start_time / end_time, 10m/5m/30s wrap warnings, and rash photo inspection.',
    },
    {
      slug: 'structured-soap-charting',
      icon: ClipboardList,
      badge: 'MDCN-Grade EHR',
      title: 'Structured SOAP Clinical Documentation',
      desc: 'Fast split-screen charting for Chief Complaint, Body of Hx, Assessment, and Plan compliant with MDCN audit expectations.',
    },
    {
      slug: 'eprescriptions-and-referrals',
      icon: Pill,
      badge: '1-Click PDF & Orders',
      title: '1-Click PDF E-Prescriptions, Labs & Referrals',
      desc: 'Add Drug, Dosage, Frequency, and Duration rows—or lab/radiology/hospital referrals—rendered cleanly for verification at partner.mangahealthcare.com.',
    },
    {
      slug: 'biweekly-payout-ledger',
      icon: Wallet,
      badge: '14-Day Settlement',
      title: 'Biweekly Accrued Payout Ledger & Locum ID Track',
      desc: 'NUBAN-verified bank resolution, platform-governed NGN rates, ACCRUED → PAID_BIWEEKLY settlement, and Admin-issued LOC-XXXX locum coverage.',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 pt-10 pb-20 space-y-12">
      <div className="max-w-3xl space-y-4">
        <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1.5 rounded-full inline-block border border-[#b1dbb8]">
          doctor.mangahealthcare.com/features
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#080331] font-normal leading-[1.06] tracking-[-0.03em]">
          Clinical EHR &amp; consultation tools built for speed and safety.
        </h1>
        <p className="text-base text-[#222326]/80 leading-relaxed">
          Select any clinician capability below to see how it works inside the doctor portal and how it elevates your daily clinical practice.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.slug}
              href={`/features/${item.slug}`}
              className="bg-white rounded-[24px] p-7 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.05)] hover:border-[#0a3922]/40 transition flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-[#ebf0f8] text-[#4865ff] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider bg-[#f8f3eb] text-[#080331] px-2.5 py-1 rounded-full">
                    {item.badge}
                  </span>
                </div>
                <h2 className="font-serif text-xl text-[#080331] font-normal group-hover:text-[#0f3e17] transition">
                  {item.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#747679] leading-relaxed">{item.desc}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4865ff]">
                <span>Explore feature details</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>
          );
        })}
      </div>

      <div className="bg-[#0a3922] text-white rounded-[28px] p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <h2 className="font-serif text-2xl sm:text-3xl font-normal">
            Ready to practice on doctor.mangahealthcare.com?
          </h2>
          <p className="text-xs sm:text-sm text-[#d2f2e3]">
            Submit your MDCN, CPCN, or NACP credentials in minutes via guided onboarding.
          </p>
        </div>
        <TrackedLink
          href="/auth?mode=apply"
          eventName="begin_onboarding"
          eventProps={{ surface: 'doctor', placement: 'features_footer' }}
          className="bg-[#4865ff] text-white px-7 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 shrink-0"
        >
          <span>Apply as a Clinician</span>
          <ArrowRight className="w-4 h-4" />
        </TrackedLink>
      </div>
    </div>
  );
}
