import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  FileUp,
  Hospital,
  Lock,
  Pill,
  SearchCheck,
} from 'lucide-react';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';

export const metadata: Metadata = buildMarketingMetadata({
  surface: 'partner',
  path: '/features',
  title: 'Partner Portal Features — Digital E-Rx, Lab Upload & Scoped Lookup',
  description:
    'Explore rapid counter Patient ID verification, prescriber MDCN verification, PDF lab & radiology report uploads, hospital referral continuity, and NDPR access logs.',
});

export default function PartnerFeaturesPage() {
  const items = [
    {
      slug: 'patient-id-lookup',
      icon: SearchCheck,
      badge: 'Zero Hardware Bloat',
      tone: 'bg-white border-[#efeeeb]',
      title: '1-Input Patient ID (PAT-XXXX) Counter Lookup',
      desc: 'Fast browser-based counter lookup designed for desktop, laptop, and reception tablets with zero EHR integration overhead.',
    },
    {
      slug: 'eprescription-verification',
      icon: Pill,
      badge: 'Retail Pharmacies',
      tone: 'bg-[#e1f4df] border-[#b1dbb8]',
      title: 'Tamper-Proof Digital E-Prescription Dispensing',
      desc: 'Displays standardized drug dosage, frequency, duration, ordering doctor name, MDCN license number, and 1-click dispensed confirmation.',
    },
    {
      slug: 'diagnostic-result-upload',
      icon: FileUp,
      badge: 'Labs & Radiology',
      tone: 'bg-[#ebf0f8] border-[#4865ff]/25',
      title: 'Diagnostic Lab & Radiology Report Uploads',
      desc: 'Retrieve exact physician lab or imaging requests cleanly and upload completed PDF reports straight back to patient & clinician.',
    },
    {
      slug: 'referral-continuity',
      icon: Hospital,
      badge: 'Referral Hospitals',
      tone: 'bg-[#ffede8] border-[#ff643b]/30',
      title: 'Hospital & Specialist Referral Continuity',
      desc: 'Referral Hospitals & Clinics view structured clinical referral context, allergies, prescriptions, and lab reports cleanly (excluding private therapy notes).',
    },
    {
      slug: 'ndpr-audit-compliance',
      icon: Lock,
      badge: 'NDPA / NDPR',
      tone: 'bg-[#b1dbb8]/65 border-[#0f3e17]/15 md:col-span-2',
      title: 'Scoped Privacy & Immutable NDPR Audit Trail',
      desc: 'Least-privilege facility scoping guarantees each partner tier sees only authorized orders while writing immutable audit_log records automatically.',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 pt-10 pb-20 space-y-12">
      <div className="max-w-3xl space-y-4">
        <span className="eyebrow-label text-[#4865ff] bg-[#ebf0f8] px-3.5 py-1.5 rounded-full inline-block">
          partner.mangahealthcare.com/features
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#080331] font-normal leading-[1.06] tracking-[-0.03em]">
          Built for rapid counter &amp; reception fulfillment workflows.
        </h1>
        <p className="text-base text-[#222326]/80 leading-relaxed">
          Click any partner capability below to inspect how it fits your pharmacy dispensary, laboratory reception, radiology desk, or hospital outpatient unit.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.slug}
              href={`/features/${item.slug}`}
              className={`rounded-[24px] p-7 border shadow-[0_8px_20px_rgba(75,68,57,0.05)] hover:border-[#0a3922]/40 transition flex flex-col justify-between space-y-4 group ${item.tone}`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-white text-[#0a3922] flex items-center justify-center border border-[#efeeeb]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider bg-white text-[#080331] px-2.5 py-1 rounded-full">
                    {item.badge}
                  </span>
                </div>
                <h2 className="font-serif text-2xl text-[#080331] font-normal group-hover:text-[#0f3e17] transition">
                  {item.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#222326]/80 leading-relaxed">{item.desc}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4865ff]">
                <span>Explore feature details</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>
          );
        })}
      </div>

      <TrackedLink
        href="/auth?flow=signup"
        eventName="begin_onboarding"
        eventProps={{ surface: 'partner', placement: 'features_footer' }}
        className="bg-[#0a3922] text-white px-7 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 hover:bg-[#0f3e17] transition"
      >
        <span>Accredit Your Facility</span>
        <ArrowRight className="w-4 h-4" />
      </TrackedLink>
    </div>
  );
}
