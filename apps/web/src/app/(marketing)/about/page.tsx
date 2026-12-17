import React from 'react';
import { AlertTriangle, Lock, ShieldCheck } from 'lucide-react';
import { MarketingPageShell } from '@manga/portal-core/components/ecosystem/EcosystemChrome';
import { PortalLink } from '@manga/portal-core/components/ecosystem/PortalLink';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata = buildMarketingMetadata({
  surface: 'marketing',
  path: '/about',
  title: 'About Manga Healthcare — Safe, Dignified Nigerian Telemedicine',
  description:
    'Learn how Manga Healthcare unites pre-payment emergency triage, MDCN-verified clinicians, NDPA/NDPR audit logging, and accredited local pharmacies & labs across Nigeria.',
});

export default function MarketingAboutPage() {
  return (
    <MarketingPageShell activeSurface="marketing">
      <div className="max-w-6xl mx-auto px-4 md:px-6 pt-10 pb-20 space-y-16">
        <div className="max-w-3xl space-y-4">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1.5 rounded-full border border-[#b1dbb8]">
            ABOUT MANGA HEALTHCARE
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] text-[#080331] font-normal leading-[1.05] tracking-[-0.03em]">
            Making licensed, empathetic healthcare accessible without compromising clinical safety.
          </h1>
          <p className="text-base sm:text-lg text-[#222326]/80 leading-relaxed">
            Manga Healthcare connects patients across Nigeria with MDCN-verified physicians, psychiatrists, counsellors, clinical psychologists, and local pharmacy, diagnostic lab, and referral hospital partners under strict NDPA/NDPR governance.
          </p>
        </div>

        {/* Begun-inspired Editorial Quote Strip */}
        <div className="bg-white rounded-[28px] p-8 sm:p-10 border border-[#efeeeb] shadow-[0_10px_28px_rgba(75,68,57,0.06)]">
          <blockquote className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal leading-snug tracking-[-0.02em] max-w-4xl">
            &ldquo;Great telemedicine never competes with emergency rooms—it screens out danger early, listens calmly even over low bandwidth, and leaves patients with verifiable prescriptions.&rdquo;
          </blockquote>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#ffede8] rounded-[24px] p-7 border border-[#ff643b]/30 space-y-3">
            <AlertTriangle className="w-6 h-6 text-[#ff643b]" />
            <h2 className="font-serif text-2xl text-[#080331] font-normal">
              Pre-Payment Safety Gate
            </h2>
            <p className="text-xs sm:text-sm text-[#222326]/85 leading-relaxed">
              We halt remote booking whenever acute red-flag symptoms appear—prioritizing patient survival and 112 ambulance redirection over transaction volume.
            </p>
          </div>
          <div className="bg-[#e1f4df] rounded-[24px] p-7 border border-[#b1dbb8] space-y-3">
            <ShieldCheck className="w-6 h-6 text-[#0f3e17]" />
            <h2 className="font-serif text-2xl text-[#080331] font-normal">
              Strict Regulatory Vetting
            </h2>
            <p className="text-xs sm:text-sm text-[#0f3e17] leading-relaxed">
              Every clinician (MDCN / CPCN / NACP) and fulfillment facility (PCN / MLSCN / HEFAMAA) clears manual Ops verification before entering live clinical workflows.
            </p>
          </div>
          <div className="bg-[#ebf0f8] rounded-[24px] p-7 border border-[#4865ff]/20 space-y-3">
            <Lock className="w-6 h-6 text-[#4865ff]" />
            <h2 className="font-serif text-2xl text-[#080331] font-normal">
              NDPA / NDPR Accountability
            </h2>
            <p className="text-xs sm:text-sm text-[#222326]/85 leading-relaxed">
              Clinical bio-data, rash photos, SOAP charts, and PAT-XXXX partner lookups are encrypted and permanently logged in immutable audit trails.
            </p>
          </div>
        </div>

        <div className="bg-[#0a3922] text-white rounded-[32px] p-8 md:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#b1dbb8]">
              Leadership &amp; Clinical Governance
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-white font-normal">
              Dr. Precious David-Okoro, Founder &amp; Clinical Lead
            </h2>
            <p className="text-xs sm:text-sm text-[#cfe7d3] leading-relaxed">
              Built with practicing Nigerian physicians, clinical psychologists, and health-infrastructure engineers so patients get dependable answers—and clinicians get structured tools and biweekly payouts.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 shrink-0">
            <PortalLink
              portal="doctor"
              path="/"
              className="bg-[#4865ff] text-white px-5 py-3 rounded-full text-xs font-semibold text-center hover:brightness-110 transition"
            >
              Clinician Ecosystem (doctor.*) →
            </PortalLink>
            <PortalLink
              portal="partner"
              path="/"
              className="bg-white text-[#080331] px-5 py-3 rounded-full text-xs font-semibold text-center hover:bg-[#e1f4df] transition"
            >
              Partner Fulfillment (partner.*) →
            </PortalLink>
            <PortalLink
              portal="legal"
              path="/"
              className="border border-white/25 text-white px-5 py-2.5 rounded-full text-xs font-medium text-center hover:bg-white/10 transition"
            >
              Legal &amp; NDPR Hub (legal.*)
            </PortalLink>
          </div>
        </div>
      </div>
    </MarketingPageShell>
  );
}
