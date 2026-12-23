import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowUpRight,
  FileUp,
  FlaskConical,
  Hospital,
  Lock,
  Pill,
  Scan,
  SearchCheck,
  ShieldCheck,
} from 'lucide-react';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';
import { PartnerWorkspacePreviewMockup } from '@manga/portal-core/components/marketing/ProductScreenMockup';

export const metadata: Metadata = buildMarketingMetadata({
  surface: 'partner',
  path: '/features',
  title: 'Partner Products — Digital E-Rx, Lab Upload & Scoped Lookup',
  description:
    'Explore partner fulfillment products: 1-input PAT-XXXX counter lookup, prescriber MDCN verification, PDF lab & radiology report uploads, hospital referral continuity, and NDPR audit logs.',
});

const PARTNER_PRODUCT_DIRECTORY = [
  {
    slug: 'patient-id-lookup',
    icon: SearchCheck,
    tileBg: 'bg-[#e1f4df] border-[#b1dbb8] text-[#0a3922]',
    title: 'PAT-XXXX Counter Lookup',
    desc: 'Zero-hardware browser verification built for reception desks, laptops, and tablets.',
  },
  {
    slug: 'eprescription-verification',
    icon: Pill,
    tileBg: 'bg-[#0a3922] border-[#0a3922] text-[#e1f4df]',
    title: 'Digital E-Rx Dispensing',
    desc: 'Clear dosage, frequency & duration fields eliminate illegible handwriting errors.',
  },
  {
    slug: 'eprescription-verification',
    icon: ShieldCheck,
    tileBg: 'bg-[#f8f3eb] border-[#e3ddd2] text-[#0f3e17]',
    title: 'MDCN Prescriber Stamp',
    desc: 'Verify ordering clinician name and active Nigerian license ID on every order.',
  },
  {
    slug: 'diagnostic-result-upload',
    icon: FlaskConical,
    tileBg: 'bg-[#ebf0f8] border-[#4865ff]/25 text-[#4865ff]',
    title: 'Diagnostic Lab Orders',
    desc: 'Pull scoped physician test panels and upload completed laboratory report PDFs.',
  },
  {
    slug: 'diagnostic-result-upload',
    icon: Scan,
    tileBg: 'bg-[#b6ced5]/45 border-[#b6ced5] text-[#080331]',
    title: 'Radiology Scan Requests',
    desc: 'View exact imaging indications and attach signed radiologist findings digitally.',
  },
  {
    slug: 'referral-continuity',
    icon: Hospital,
    tileBg: 'bg-[#ffede8] border-[#ff643b]/25 text-[#ff643b]',
    title: 'Referral Continuity View',
    desc: 'Outpatient hospitals review handoff notes, allergies & labs before physical admission.',
  },
  {
    slug: 'diagnostic-result-upload',
    icon: FileUp,
    tileBg: 'bg-[#b1dbb8]/55 border-[#0f3e17]/15 text-[#0a3922]',
    title: 'Instant PDF Return Flow',
    desc: 'Uploaded results sync directly back to the patient & ordering physician timeline.',
  },
  {
    slug: 'ndpr-audit-compliance',
    icon: Lock,
    tileBg: 'bg-[#080331] border-[#080331] text-white',
    title: 'NDPR audit_log Shield',
    desc: 'Immutable timestamped access trails with therapy notes permanently shielded.',
  },
];

export default function PartnerProductsPage() {
  return (
    <div className="space-y-20 sm:space-y-24 pb-24">
      {/* 1. Editorial Hero + Populated Partner Counter Workspace Preview */}
      <section className="w-full bg-gradient-to-b from-[#f8f3eb] via-white/70 to-[#f8f3eb] pt-36 sm:pt-44 pb-12 px-4 md:px-8">
        <div className="max-w-7xl mx-auto space-y-12 sm:space-y-14">
          <div className="max-w-4xl mx-auto text-center space-y-5">
            <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4865ff] bg-[#ebf0f8] px-3.5 py-1.5 rounded-full">
              PARTNER PORTAL PRODUCTS
            </span>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] text-[#080331] font-normal leading-[1.05] tracking-[-0.03em]">
              Built for rapid counter &amp; reception fulfillment workflows.
            </h1>
            <p className="text-base sm:text-lg text-[#5a5c63] max-w-2xl mx-auto leading-relaxed">
              Connect your pharmacy, diagnostic lab, radiology center, or referral hospital directly to verified clinicians—no POS hardware changes and zero Beta software fees.
            </p>
          </div>

          <PartnerWorkspacePreviewMockup />
        </div>
      </section>

      {/* 2. Doxy.me-Style Partner Products Directory */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 space-y-10 sm:space-y-12">
        <div className="max-w-3xl space-y-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#0f3e17] block">
            BUILT-IN FULFILLMENT PRODUCTS
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[44px] text-[#080331] font-normal leading-[1.08] tracking-[-0.03em]">
            Every tool built into partner.mangahealthcare.com
          </h2>
          <p className="text-sm sm:text-base text-[#5a5c63] leading-relaxed max-w-2xl">
            Inspect how each fulfillment product scopes visibility cleanly to your PCN, MLSCN, RRBN, or HEFAMAA facility accreditation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7">
          {PARTNER_PRODUCT_DIRECTORY.map((item) => {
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
