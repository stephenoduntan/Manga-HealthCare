import React from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Calendar,
  ClipboardList,
  Clock,
  FileText,
  HeartPulse,
  Pill,
  ShieldCheck,
  Video,
  Wallet,
} from 'lucide-react';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';
import { DoctorWorkspacePreviewMockup } from '@manga/portal-core/components/marketing/ProductScreenMockup';

export const metadata = buildMarketingMetadata({
  surface: 'doctor',
  path: '/features',
  title: 'Clinician Products — SOAP EHR, Scheduling, E-Rx & Biweekly Ledger',
  description:
    'Explore clinician products on doctor.mangahealthcare.com: pinned allergy snapshots, weekly slot calendars, 3G clinical rooms, structured SOAP charting, PDF e-prescriptions, and biweekly NUBAN payouts.',
});

const DOCTOR_PRODUCT_DIRECTORY = [
  {
    slug: 'patient-intake-snapshot',
    icon: HeartPulse,
    tileBg: 'bg-[#ffede8] border-[#ff643b]/25 text-[#ff643b]',
    title: 'Intake & Allergy Snapshot',
    desc: 'Pinned severe drug allergies, blood group, genotype & conditions surfaced pre-call.',
  },
  {
    slug: 'availability-and-live-queue',
    icon: Calendar,
    tileBg: 'bg-[#ebf0f8] border-[#4865ff]/25 text-[#4865ff]',
    title: 'Weekly Slot Calendar',
    desc: 'Configure daily hours, block leave dates & toggle Pause Consultation in one click.',
  },
  {
    slug: 'availability-and-live-queue',
    icon: ShieldCheck,
    tileBg: 'bg-[#0a3922] border-[#0a3922] text-[#e1f4df]',
    title: 'Locum Surge ID (LOC-XXXX)',
    desc: 'Fast OTP credentialing for vetted locum physicians claiming peak Instant Lobby demand.',
  },
  {
    slug: 'multi-modal-clinical-room',
    icon: Video,
    tileBg: 'bg-[#080331] border-[#080331] text-white',
    title: 'Multi-Modal Care Room',
    desc: 'WebRTC video, audio & encrypted text chat built to hold steady across Nigerian 3G.',
  },
  {
    slug: 'multi-modal-clinical-room',
    icon: Clock,
    tileBg: 'bg-[#b6ced5]/45 border-[#b6ced5] text-[#080331]',
    title: 'Attendance & Timer Guard',
    desc: 'Slot-time entry lock, 30s heartbeats & 10m/5m/30s countdowns protecting fair payouts.',
  },
  {
    slug: 'structured-soap-charting',
    icon: ClipboardList,
    tileBg: 'bg-[#e1f4df] border-[#b1dbb8] text-[#0f3e17]',
    title: 'Structured SOAP EHR',
    desc: 'Split-screen charting for Chief Complaint, Body of Hx, Assessment & Plan records.',
  },
  {
    slug: 'eprescriptions-and-referrals',
    icon: Pill,
    tileBg: 'bg-[#b1dbb8]/55 border-[#0f3e17]/15 text-[#0a3922]',
    title: '1-Click PDF E-Prescriptions',
    desc: 'Generate MDCN-stamped medication orders verifiable instantly at partner pharmacies.',
  },
  {
    slug: 'eprescriptions-and-referrals',
    icon: FileText,
    tileBg: 'bg-[#f8f3eb] border-[#e3ddd2] text-[#080331]',
    title: 'Lab & Hospital Referrals',
    desc: 'Issue structured diagnostic test requisitions & specialist handoff notes via PAT-XXXX.',
  },
  {
    slug: 'biweekly-payout-ledger',
    icon: Wallet,
    tileBg: 'bg-[#ebf0f8] border-[#4865ff]/25 text-[#4865ff]',
    title: 'Biweekly Payout Ledger',
    desc: 'Track ACCRUED → PAID_BIWEEKLY settlement directly into your verified NUBAN account.',
  },
];

export default function DoctorProductsPage() {
  return (
    <div className="space-y-20 sm:space-y-24 pb-24">
      {/* 1. Editorial Hero + Populated Clinician Workspace Preview */}
      <section className="w-full bg-gradient-to-b from-[#f8f3eb] via-white/70 to-[#f8f3eb] pt-36 sm:pt-44 pb-12 px-4 md:px-8">
        <div className="max-w-7xl mx-auto space-y-12 sm:space-y-14">
          <div className="max-w-4xl mx-auto text-center space-y-5">
            <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1.5 rounded-full border border-[#b1dbb8]">
              DOCTOR PORTAL PRODUCTS
            </span>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] text-[#080331] font-normal leading-[1.05] tracking-[-0.03em]">
              Clinical EHR &amp; consultation tools built for speed and safety.
            </h1>
            <p className="text-base sm:text-lg text-[#5a5c63] max-w-2xl mx-auto leading-relaxed">
              Everything verified Nigerian physicians, psychiatrists, counsellors, clinical psychologists, and locums need to chart cleanly and get paid reliably.
            </p>
          </div>

          <DoctorWorkspacePreviewMockup />
        </div>
      </section>

      {/* 2. Doxy.me-Style Clinician Products Directory */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 space-y-10 sm:space-y-12">
        <div className="max-w-3xl space-y-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#4865ff] block">
            BUILT-IN CLINICIAN PRODUCTS
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[44px] text-[#080331] font-normal leading-[1.08] tracking-[-0.03em]">
            Every workflow inside doctor.mangahealthcare.com
          </h2>
          <p className="text-sm sm:text-base text-[#5a5c63] leading-relaxed max-w-2xl">
            Click any product tile below to inspect its clinical guardrails, time-tracking protections, and day-to-day benefit inside your practice.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7">
          {DOCTOR_PRODUCT_DIRECTORY.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                href={`/features/${item.slug}`}
                className="group bg-white rounded-[16px] p-4 sm:p-5 border border-[#efeeeb] hover:border-[#0a3922]/30 shadow-[0_6px_20px_rgba(75,68,57,0.05)] hover:shadow-[0_14px_32px_rgba(75,68,57,0.10)] hover:-translate-y-0.5 transition-all duration-300 flex items-start gap-4"
              >
                <div
                  className={`w-16 h-16 rounded-2xl shrink-0 flex items-center justify-center border transition-transform duration-300 group-hover:scale-105 ${item.tileBg}`}
                >
                  <Icon className="w-7 h-7" />
                </div>

                <div className="flex-1 min-w-0 space-y-1 pt-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-sans text-[17px] font-semibold tracking-[-0.02em] text-[#080331] group-hover:text-[#0a3922] transition-colors leading-snug">
                      {item.title}
                    </h3>
                    <ArrowUpRight className="w-4 h-4 text-[#747679] opacity-60 group-hover:opacity-100 group-hover:text-[#4865ff] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                  </div>
                  <p className="text-[13.5px] text-[#5e5e5e] leading-[1.45]">
                    {item.desc}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
