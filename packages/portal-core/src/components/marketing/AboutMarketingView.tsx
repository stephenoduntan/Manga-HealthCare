import React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  HeartPulse,
  Lock,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
} from 'lucide-react';
import { PortalLink } from '@manga/portal-core/components/ecosystem/PortalLink';
import type { MarketingSurface } from './SubdomainMarketingNavbar';

const VALUES = [
  {
    num: '01',
    title: 'Safety Before Revenue',
    desc: 'Our mandatory 8-point emergency screen halts acute red flags at ₦0 and immediately surfaces 112 / 767 ambulance dialers before checkout ever opens.',
    accent: 'bg-[#ffede8] border-[#ff643b]/25',
    badgeColor: 'text-[#ff643b]',
  },
  {
    num: '02',
    title: 'Radical Clinical Integrity',
    desc: 'Every physician, mental health specialist, and partner facility clears manual regulatory vetting (MDCN, CPCN/CASSON, NACP/NPA, IDN, PCN, MLSCN, RRBN, HEFAMAA) before activation.',
    accent: 'bg-[#e1f4df] border-[#b1dbb8]',
    badgeColor: 'text-[#0f3e17]',
  },
  {
    num: '03',
    title: 'Privacy & Patient Dignity',
    desc: 'Strict NDPA / NDPR encryption, consent-gated records, role-scoped PAT-XXXX partner lookups, and permanently shielded mental health therapy notes.',
    accent: 'bg-[#ebf0f8] border-[#4865ff]/20',
    badgeColor: 'text-[#4865ff]',
  },
  {
    num: '04',
    title: 'Built for Real Networks',
    desc: 'Zero app downloads required. Consultation rooms adapt gracefully from HD Video to Audio or 3G Chat, paired with local Paystack Card, Bank Transfer, and USSD checkout.',
    accent: 'bg-white border-[#e6e3dc]',
    badgeColor: 'text-[#080331]',
  },
];

const DIFFERENTIATORS = [
  {
    num: '01',
    title: 'Pre-payment 8-symptom emergency gate (₦0 halt)',
    manga: 'Urgent red flags stop booking before a single Naira is charged and direct patients to 112 / 767 immediately.',
    generic: 'Distressed emergency patients wait in remote queues and get charged for calls that require a hospital.',
  },
  {
    num: '02',
    title: 'One-time portable bio-data & pinned allergy vault',
    manga: 'Blood group, genotype, chronic conditions, and severe allergies load automatically inside every clinician sidebar.',
    generic: 'Patients repeat their entire medical history from scratch on every consultation.',
  },
  {
    num: '03',
    title: 'Verifiable PAT-XXXX pharmacy, lab & hospital loop',
    manga: 'MDCN-stamped PDF prescriptions and lab requisitions verify cleanly at accredited Nigerian facilities in seconds.',
    generic: 'Patients receive unverified chat screenshots or blurry notes that pharmacies cannot authenticate.',
  },
  {
    num: '04',
    title: 'Protected 45-min mental health slots & shielded notes',
    manga: 'Psychiatrists, counsellors, and clinical psychologists operate strictly on uninterrupted scheduled windows with private records locked.',
    generic: 'Rushed drop-in queues erode continuity and expose sensitive consultation transcripts.',
  },
];

export function AboutMarketingView({
  activeSurface = 'marketing',
}: {
  activeSurface?: MarketingSurface;
}) {
  return (
    <div className="w-full">
      {/* 1. Hero (Text + Description) */}
      <section className="w-full bg-white pt-32 sm:pt-44 pb-16 sm:pb-24 px-4 md:px-8 border-b border-[#efeeeb]">
        <div className="max-w-4xl mx-auto flex flex-col items-center text-center space-y-6 sm:space-y-8">
          <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#0f3e17]">
            About Manga Healthcare
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-[58px] text-[#080331] font-normal leading-[1.04] tracking-[-0.03em]">
            Healthcare built for calm clarity, clinical safety, and everyday Nigerian realities.
          </h1>
          <p className="text-base sm:text-lg text-[#5a5c63] leading-relaxed max-w-2xl">
            Manga Healthcare connects individuals and families across Nigeria with licensed physicians, mental health specialists, pharmacies, diagnostic labs, and referral hospitals inside one safety-first digital ecosystem.
          </p>
        </div>
      </section>

      {/* 2. Why We Built Manga Healthcare */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 py-16 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0f3e17] block">
              Why We Built Manga Healthcare
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[44px] text-[#080331] font-normal leading-[1.08] tracking-[-0.025em]">
              Closing the gap between crowded waiting rooms and fragmented online advice.
            </h2>
            <p className="text-sm sm:text-base text-[#5a5c63] leading-relaxed">
              Across Nigeria, families lose hours commuting and waiting in congested clinics for everyday illnesses, prescription renewals, or follow-up questions—while distance and stigma keep too many people away from confidential mental health care.
            </p>
            <p className="text-sm sm:text-base text-[#5a5c63] leading-relaxed">
              Generic video apps were not built to solve that safely: they drop on 3G networks, charge patients before checking for emergencies, and hand out unverified chat messages instead of structured clinical documentation. We built Manga Healthcare to close the full loop calmly and responsibly.
            </p>
          </div>

          <div className="lg:col-span-6 bg-white rounded-[28px] p-7 sm:p-10 border border-[#e8e5de] shadow-[0_14px_36px_rgba(75,68,57,0.06)] space-y-6">
            <blockquote className="font-serif text-2xl sm:text-[26px] text-[#080331] font-normal leading-[1.28] tracking-[-0.015em]">
              “Great telemedicine never competes with emergency rooms—it screens out danger early, listens calmly even over low bandwidth, and leaves patients with verifiable prescriptions.”
            </blockquote>
            <div className="text-xs text-[#5a5c63] pt-1">
              <strong className="text-[#080331] block text-sm">Dr. Precious David-Okoro</strong>
              <span>Founder &amp; Clinical Lead, Manga Healthcare</span>
            </div>

            <div className="pt-4 border-t border-[#f1efe9] grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="bg-[#ffede8] rounded-xl p-3 space-y-1">
                <span className="font-mono text-[10px] font-semibold text-[#ff643b] block">01 • GATE</span>
                <strong className="text-[#080331] block leading-snug">Pre-Payment 112 Safety Triage</strong>
              </div>
              <div className="bg-[#ebf0f8] rounded-xl p-3 space-y-1">
                <span className="font-mono text-[10px] font-semibold text-[#4865ff] block">02 • CARE</span>
                <strong className="text-[#080331] block leading-snug">3G Browser Consultation</strong>
              </div>
              <div className="bg-[#e1f4df] rounded-xl p-3 space-y-1">
                <span className="font-mono text-[10px] font-semibold text-[#0f3e17] block">03 • LOOP</span>
                <strong className="text-[#080331] block leading-snug">PAT-XXXX Local Fulfillment</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Mission & Vision Statement */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 pb-16 sm:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <article className="bg-[#0a3922] text-white rounded-[32px] p-8 sm:p-12 flex flex-col justify-between gap-10">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] bg-white/15 text-[#e1f4df] px-3.5 py-1.5 rounded-full">
                Our Mission
              </span>
              <span className="w-10 h-10 rounded-full bg-white/10 text-[#b1dbb8] flex items-center justify-center">
                <Compass className="w-5 h-5" />
              </span>
            </div>
            <p className="font-serif text-2xl sm:text-3xl lg:text-[32px] font-normal leading-[1.2] tracking-[-0.02em] text-white">
              To put licensed, empathetic medical and behavioral healthcare within reach of every Nigerian browser—safeguarded by uncompromising emergency triage, verifiable clinical records, and trusted local fulfillment.
            </p>
          </article>

          <article className="bg-[#e1f4df] text-[#080331] rounded-[32px] p-8 sm:p-12 border border-[#b1dbb8] flex flex-col justify-between gap-10">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] bg-white text-[#0f3e17] px-3.5 py-1.5 rounded-full">
                Our Vision
              </span>
              <span className="w-10 h-10 rounded-full bg-white/80 text-[#0a3922] flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </span>
            </div>
            <p className="font-serif text-2xl sm:text-3xl lg:text-[32px] font-normal leading-[1.2] tracking-[-0.02em] text-[#080331]">
              A connected African health ecosystem where geography, bandwidth, or clinic queues never stand between a patient and timely, dignified care—and where every clinician practices with structured tools and predictable livelihoods.
            </p>
          </article>
        </div>
      </section>

      {/* 4. Values */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 pb-16 sm:pb-24 space-y-10 sm:space-y-12">
        <div className="max-w-2xl space-y-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0f3e17] block">
            Our Values
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[44px] text-[#080331] font-normal leading-[1.08] tracking-[-0.025em]">
            Principles that govern every line of code and clinical protocol.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {VALUES.map((val) => (
            <article
              key={val.num}
              className={`rounded-[28px] p-7 sm:p-9 border space-y-4 ${val.accent}`}
            >
              <span className={`font-serif text-4xl font-normal leading-none block ${val.badgeColor}`}>
                {val.num}
              </span>
              <h3 className="font-serif text-2xl sm:text-[28px] text-[#080331] font-normal leading-snug">
                {val.title}
              </h3>
              <p className="text-sm sm:text-base text-[#222326]/80 leading-relaxed">
                {val.desc}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* 5. What Makes Us Different (Dark Forest Band) */}
      <section data-nav-theme="dark" className="w-full bg-[#061b12] text-white py-20 sm:py-28 px-4 md:px-8">
        <div className="max-w-6xl mx-auto space-y-12 sm:space-y-14">
          <div className="max-w-3xl mx-auto text-center space-y-3.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7ed99a] block">
              What Makes Us Different
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[44px] text-white font-normal leading-[1.08] tracking-[-0.025em]">
              Purpose-built clinical infrastructure, not a generic video call wrapper.
            </h2>
          </div>

          <div className="flex flex-col gap-3.5 max-w-4xl mx-auto">
            {DIFFERENTIATORS.map((item) => (
              <div
                key={item.num}
                className="rounded-[24px] border border-[#8a948f]/15 p-6 sm:p-8 flex flex-col md:flex-row md:items-center gap-6 md:gap-10"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(30, 49, 41, 0.48) -16%, rgba(30, 49, 41, 0.14) 116%)',
                }}
              >
                <div className="shrink-0 md:w-16">
                  <span className="font-serif text-4xl text-white font-normal leading-none block">
                    {item.num}
                  </span>
                </div>
                <div className="flex-1 space-y-3">
                  <h3 className="text-base sm:text-lg font-medium text-white leading-snug">
                    {item.title}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                    <div className="rounded-xl bg-[#0e2d1f] border border-[#48d46d]/25 p-3.5 space-y-1">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#48d46d]">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Manga Healthcare
                      </span>
                      <p className="text-[#dce7e1] leading-relaxed">{item.manga}</p>
                    </div>
                    <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5 space-y-1">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#8a948f]">
                        <AlertTriangle className="w-3.5 h-3.5" /> Generic Apps
                      </span>
                      <p className="text-[#8a948f] leading-relaxed">{item.generic}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Who Can Use Manga Healthcare */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 py-16 sm:py-24 space-y-10 sm:space-y-12">
        <div className="max-w-3xl space-y-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0f3e17] block">
            Who Can Use Manga Healthcare
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[44px] text-[#080331] font-normal leading-[1.08] tracking-[-0.025em]">
            One connected platform serving three groups across Nigeria.
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Patients & Families (Wide featured card) */}
          <article className="lg:col-span-6 bg-[#f8f3eb] rounded-[32px] p-8 sm:p-10 border border-[#e3ddd2] flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <span className="w-12 h-12 rounded-2xl bg-white border border-[#e6e3dc] text-[#ff643b] flex items-center justify-center">
                <HeartPulse className="w-6 h-6" />
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal">
                Patients &amp; Families
              </h3>
              <p className="text-sm sm:text-base text-[#5a5c63] leading-relaxed">
                Adults, parents, caregivers, and individuals seeking everyday primary care, chronic condition follow-ups, or confidential mental health therapy from any phone or laptop browser.
              </p>
              <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-[#080331]">
                <span className="bg-white px-3 py-1 rounded-full border border-[#e6e3dc]">Instant GP Lobby</span>
                <span className="bg-white px-3 py-1 rounded-full border border-[#e6e3dc]">17 Specialties</span>
                <span className="bg-white px-3 py-1 rounded-full border border-[#e6e3dc]">PDF E-Prescriptions</span>
              </div>
            </div>
            <PortalLink
              portal="marketing"
              path="/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0a3922] hover:underline"
            >
              <span>Explore Patient Care</span>
              <ArrowRight className="w-4 h-4" />
            </PortalLink>
          </article>

          {/* Right stack: Clinicians + Partners */}
          <div className="lg:col-span-6 flex flex-col gap-6">
            <article className="bg-[#0a3922] text-white rounded-[28px] p-7 sm:p-8 flex flex-col justify-between gap-5 flex-1">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-white/10 text-[#b1dbb8] flex items-center justify-center">
                    <Stethoscope className="w-5 h-5" />
                  </span>
                  <h3 className="font-serif text-2xl text-white font-normal">
                    Doctors, Therapists &amp; Locums
                  </h3>
                </div>
                <p className="text-sm text-[#d2f2e3] leading-relaxed">
                  MDCN-verified physicians, specialists, counsellors, clinical psychologists, dietitians, and locum doctors seeking flexible remote practice, structured SOAP EHR tools, and biweekly NUBAN payouts.
                </p>
              </div>
              <PortalLink
                portal="doctor"
                path="/"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#7ed99a] hover:underline"
              >
                <span>Open Clinician Portal (doctor.*)</span>
                <ArrowRight className="w-4 h-4" />
              </PortalLink>
            </article>

            <article className="bg-[#b1dbb8]/75 text-[#080331] rounded-[28px] p-7 sm:p-8 border border-[#0f3e17]/15 flex flex-col justify-between gap-5 flex-1">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-white text-[#0a3922] flex items-center justify-center">
                    <Building2 className="w-5 h-5" />
                  </span>
                  <h3 className="font-serif text-2xl text-[#080331] font-normal">
                    Pharmacies, Labs &amp; Referral Hospitals
                  </h3>
                </div>
                <p className="text-sm text-[#0f3e17] leading-relaxed">
                  PCN pharmacies, MLSCN diagnostic labs, RRBN radiology centers, and HEFAMAA referral hospitals fulfilling verified <span className="font-mono font-semibold">PAT-XXXX</span> orders with zero POS hardware changes.
                </p>
              </div>
              <PortalLink
                portal="partner"
                path="/"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0a3922] hover:underline"
              >
                <span>Open Partner Network (partner.*)</span>
                <ArrowRight className="w-4 h-4" />
              </PortalLink>
            </article>
          </div>
        </div>
      </section>

      {/* 7. CTA to Join Our Team (links to /careers) */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 pb-24">
        <div className="bg-white rounded-[32px] p-8 sm:p-14 border border-[#e6e3dc] shadow-[0_16px_40px_rgba(75,68,57,0.07)] flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4865ff]">
              <Users className="w-3.5 h-3.5" /> Careers at Manga Healthcare
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal leading-tight">
              Help us build safe, human-centered healthcare infrastructure across Nigeria.
            </h2>
            <p className="text-sm sm:text-base text-[#5a5c63] leading-relaxed">
              We are bringing together full-stack engineers, clinical governance leads, triage reviewers, and partner network operations coordinators who care deeply about dignified access to care.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href={activeSurface === 'marketing' ? '/careers' : '/careers'}
              className="bg-[#0a3922] text-white px-7 py-3.5 rounded-full text-sm font-semibold hover:bg-[#0f3e17] transition inline-flex items-center gap-2 shadow-sm"
            >
              <span>Join Our Team</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <PortalLink
              portal="legal"
              path="/ndpr-privacy"
              className="border border-[#e6e3dc] text-[#080331] px-6 py-3.5 rounded-full text-sm font-medium hover:bg-[#f8f3eb] transition inline-flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5 text-[#0f3e17]" />
              <span>NDPR Hub</span>
            </PortalLink>
          </div>
        </div>
      </section>
    </div>
  );
}
