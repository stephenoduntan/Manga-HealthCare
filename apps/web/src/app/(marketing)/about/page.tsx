import React from 'react';
import { AlertTriangle, ArrowRight, Lock, PhoneCall, ShieldCheck } from 'lucide-react';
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
      <div className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 pt-32 sm:pt-48 pb-24 space-y-20 sm:space-y-24">
        {/* 1. Open Editorial Hero */}
        <section className="w-full flex flex-col items-center text-center space-y-8">
          {/* <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1.5 rounded-full border border-[#b1dbb8]">
            ABOUT MANGA HEALTHCARE
          </span> */}

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-[58px] text-[#080331] font-normal leading-[1.04] tracking-[-0.03em] max-w-5xl">
            Making licensed, empathetic healthcare accessible without compromising clinical safety.
          </h1>
          <p className="text-base sm:text-lg text-[#5a5c63] leading-relaxed max-w-3xl">
            Manga Healthcare connects patients across Nigeria with MDCN-verified physicians, psychiatrists, counsellors, clinical psychologists, and local pharmacy, diagnostic lab, and referral hospital partners under strict NDPA / NDPR governance.
          </p>
        </section>

        {/* 2. Pull-Quote & Narrative Spread */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bg-white rounded-[28px] p-8 sm:p-12 border border-[#efeeeb] shadow-[0_12px_30px_rgba(75,68,57,0.06)] flex flex-col justify-center">
            <blockquote className="font-serif text-2xl sm:text-3xl lg:text-[34px] text-[#080331] font-normal leading-[1.2] tracking-[-0.02em]">
              “Great telemedicine never competes with emergency rooms—it screens out danger early, listens calmly even over low bandwidth, and leaves patients with verifiable prescriptions.”
            </blockquote>
          </div>

          <div className="lg:col-span-5 bg-[#f8f3eb] rounded-[28px] p-8 border border-[#e3ddd2] flex flex-col justify-between gap-4 text-sm text-[#222326]/85 leading-relaxed">
            <strong className="text-[11px] uppercase tracking-[0.12em] text-[#0f3e17]">
              Why We Built This in Nigeria
            </strong>
            <p>
              Patients lose hours in congested waiting rooms for everyday illnesses—or hesitate to seek confidential therapy. Yet generic video apps break down on 3G networks and hand patients unverified screenshots instead of legible prescriptions.
            </p>
            <p>
              Manga closes the full loop: calm browser consultations, clear clinical documentation, and local <span className="font-mono font-semibold text-[#080331]">PAT-XXXX</span> fulfillment at trusted Nigerian pharmacies and labs.
            </p>
          </div>
        </section>

        {/* 3. Asymmetric Safety & Governance Architecture */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-[#ffede8] rounded-[28px] p-8 sm:p-10 border border-[#ff643b]/25 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#ff643b]">
                <AlertTriangle className="w-4 h-4" /> Clinical Safety Philosophy
              </div>
              <h2 className="font-serif text-3xl text-[#080331] font-normal leading-tight">
                Why we screen out emergencies before taking a single Naira.
              </h2>
              <p className="text-sm text-[#222326]/85 leading-relaxed max-w-xl">
                Chest pain, breathing failure, stroke signs, and uncontrolled bleeding belong in physical emergency departments—never a remote video queue. Our mandatory 8-point triage gate stops unsafe bookings at ₦0 and puts one-tap 112 / 767 ambulance dialers immediately on screen.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="bg-white px-3.5 py-2 rounded-full border border-[#ff643b]/25 font-semibold text-[#080331] inline-flex items-center gap-1.5">
                <PhoneCall className="w-3.5 h-3.5 text-[#ff643b]" /> 112 National Emergency
              </span>
              <span className="bg-white px-3.5 py-2 rounded-full border border-[#ff643b]/25 font-semibold text-[#080331]">
                767 Lagos EMS
              </span>
              <span className="bg-white px-3.5 py-2 rounded-full border border-[#ff643b]/25 font-mono text-[11px] text-[#5a5c63]">
                emergency_redirect_log
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#e1f4df] rounded-[28px] p-8 sm:p-10 border border-[#b1dbb8] space-y-4">
            <ShieldCheck className="w-6 h-6 text-[#0f3e17]" />
            <h2 className="font-serif text-3xl text-[#080331] font-normal leading-tight">
              Manual Regulatory Vetting
            </h2>
            <p className="text-sm text-[#0f3e17] leading-relaxed">
              Every clinician and fulfillment partner clears manual Ops verification before gaining access to live clinical workflows:
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-semibold text-[#0a3922]">
              {['MDCN', 'CPCN / CASSON', 'NACP / NPA', 'PCN', 'MLSCN', 'HEFAMAA'].map((body) => (
                <span key={body} className="bg-white/90 px-3 py-1 rounded-full border border-[#b1dbb8]">
                  {body}
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-12 bg-[#ebf0f8] rounded-[28px] p-7 sm:p-9 border border-[#4865ff]/20 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4865ff]">
                <Lock className="w-4 h-4" /> NDPA / NDPR Custody &amp; Accountability
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal">
                Encrypted medical records backed by immutable access logs.
              </h2>
              <p className="text-sm text-[#222326]/85 leading-relaxed">
                Bio-data profiles, uploaded rash photos, SOAP charts, and every <span className="font-mono font-semibold">PAT-XXXX</span> partner lookup are consent-gated and permanently logged so patients retain verifiable accountability.
              </p>
            </div>
            <div className="lg:col-span-5 bg-white rounded-2xl p-4 border border-[#d9e2f2] font-mono text-[11px] space-y-2">
              <div className="flex items-center justify-between bg-[#f8f3eb] px-3 py-2 rounded-lg">
                <span className="text-[#0f3e17] font-bold">CONSULT_CONSENT</span>
                <span className="text-[#5a5c63]">PAT-48291</span>
              </div>
              <div className="flex items-center justify-between bg-[#f8f3eb] px-3 py-2 rounded-lg">
                <span className="text-[#4865ff] font-bold">RX_LOOKUP_SCOPED</span>
                <span className="text-[#5a5c63]">PRT-2041</span>
              </div>
              <div className="flex items-center justify-between bg-[#e1f4df] px-3 py-2 rounded-lg">
                <span className="text-[#0a3922] font-bold">THERAPY_NOTES</span>
                <span className="text-[#0f3e17]">SHIELDED</span>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Leadership & Connected Ecosystem */}
        <section className="bg-[#0a3922] text-white rounded-[32px] p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#b1dbb8]">
              Leadership &amp; Clinical Governance
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-white font-normal leading-tight">
              Dr. Precious David-Okoro, Founder &amp; Clinical Lead
            </h2>
            <p className="text-sm text-[#cfe7d3] leading-relaxed">
              Built alongside practicing Nigerian physicians, clinical psychologists, and health-infrastructure engineers so patients get dignified answers—and clinicians get structured tools and biweekly payouts.
            </p>
          </div>
          <div className="flex flex-col gap-3 shrink-0 min-w-[260px]">
            <PortalLink
              portal="doctor"
              path="/"
              className="bg-[#4865ff] text-white px-5 py-3.5 rounded-full text-xs font-semibold text-center hover:brightness-110 transition inline-flex items-center justify-center gap-1.5"
            >
              <span>Clinician Portal (doctor.*)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </PortalLink>
            <PortalLink
              portal="partner"
              path="/"
              className="bg-white text-[#080331] px-5 py-3.5 rounded-full text-xs font-semibold text-center hover:bg-[#e1f4df] transition inline-flex items-center justify-center gap-1.5"
            >
              <span>Partner Network (partner.*)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </PortalLink>
            <PortalLink
              portal="legal"
              path="/"
              className="border border-white/25 text-white px-5 py-3 rounded-full text-xs font-medium text-center hover:bg-white/10 transition"
            >
              Legal &amp; NDPR Hub (legal.*)
            </PortalLink>
          </div>
        </section>
      </div>
    </MarketingPageShell>
  );
}
