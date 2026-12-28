import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  HeartPulse,
  Stethoscope,
} from 'lucide-react';
import { PortalLink } from '@manga/portal-core/components/ecosystem/PortalLink';
import type { MarketingSurface } from './SubdomainMarketingNavbar';

interface CollageTile {
  src: string;
  alt: string;
  span: string;
  objectPos?: string;
}

// 16 verified African & Afro-Caribbean photos (light & dark skin mix):
// Cell math: lg:grid-cols-8 => 2*(2x2) + 2*(2x1) + 12*(1x1) = 8 + 4 + 12 = 24 cells (exact 8x3 rectangle)
// sm:grid-cols-4 => 2*(2x2) + 2*(2x1) + 12*(1x1) = 20 cells (exact 4x5 rectangle)
// mobile grid-cols-2 => 2*(2x1) + 2*(2x1) + 12*(1x1) = 18 cells (exact 2x9 rectangle)
const ABOUT_COLLAGE_TILES: CollageTile[] = [
  {
    src: '/images/about/collage-01.jpg',
    alt: 'Nigerian general practitioner conducting a calm browser video consultation',
    span: 'col-span-2 row-span-1 sm:col-span-2 sm:row-span-2 lg:col-span-2 lg:row-span-2',
    objectPos: 'object-top',
  },
  {
    src: '/images/about/collage-02.jpg',
    alt: 'Lagos pharmacy consultation between pharmacist and smiling patient',
    span: 'col-span-1 row-span-1',
    objectPos: 'object-top',
  },
  {
    src: '/images/about/collage-03.jpg',
    alt: 'Afro-Caribbean radiologist inspecting chest X-ray film',
    span: 'col-span-1 row-span-1',
    objectPos: 'object-top',
  },
  {
    src: '/images/about/collage-04.jpg',
    alt: 'Two smiling Black women relaxing happily together at home',
    span: 'col-span-2 row-span-1 sm:col-span-2 sm:row-span-1 lg:col-span-2 lg:row-span-1',
    objectPos: 'object-center',
  },
  {
    src: '/images/about/collage-05.jpg',
    alt: 'Smiling African male physician at consultation desk with stethoscope',
    span: 'col-span-2 row-span-1 sm:col-span-2 sm:row-span-2 lg:col-span-2 lg:row-span-2',
    objectPos: 'object-top',
  },
  {
    src: '/images/about/collage-06.jpg',
    alt: 'Afro-African female diagnostic laboratory scientist examining sample under microscope',
    span: 'col-span-1 row-span-1',
    objectPos: 'object-center',
  },
  {
    src: '/images/about/collage-07.jpg',
    alt: 'Afro-Caribbean mother and young daughter smiling warmly together',
    span: 'col-span-1 row-span-1',
    objectPos: 'object-center',
  },
  {
    src: '/images/about/collage-08.jpg',
    alt: 'Smiling mature African patient speaking on mobile phone',
    span: 'col-span-1 row-span-1',
    objectPos: 'object-top',
  },
  {
    src: '/images/about/collage-09.jpg',
    alt: 'Light-skinned African clinician inspecting medication vial carefully',
    span: 'col-span-1 row-span-1',
    objectPos: 'object-top',
  },
  {
    src: '/images/about/collage-10.jpg',
    alt: 'African male laboratory scientist running diagnostics on microscope',
    span: 'col-span-2 row-span-1 sm:col-span-2 sm:row-span-1 lg:col-span-2 lg:row-span-1',
    objectPos: 'object-top',
  },
  {
    src: '/images/about/collage-11.jpg',
    alt: 'African couple smiling while reviewing care details together on a laptop',
    span: 'col-span-1 row-span-1',
    objectPos: 'object-top',
  },
  {
    src: '/images/about/collage-12.jpg',
    alt: 'Mother and daughter using a laptop calmly at home',
    span: 'col-span-1 row-span-1',
    objectPos: 'object-top',
  },
  {
    src: '/images/about/collage-13.jpg',
    alt: 'Nigerian clinician in blue scrubs conducting a remote consultation on laptop',
    span: 'col-span-1 row-span-1',
    objectPos: 'object-top',
  },
  {
    src: '/images/about/collage-14.jpg',
    alt: 'Satisfied mature Black man smiling while browsing his care plan on a laptop',
    span: 'col-span-1 row-span-1',
    objectPos: 'object-top',
  },
  {
    src: '/images/about/collage-15.jpg',
    alt: 'Medical specialist reviewing cervical imaging scan on tablet',
    span: 'col-span-1 row-span-1',
    objectPos: 'object-center',
  },
  {
    src: '/images/about/collage-16.jpg',
    alt: 'Joyful Black family spending healthy quality time together at home',
    span: 'col-span-1 row-span-1',
    objectPos: 'object-center',
  },
];

const OHMD_VALUES = [
  {
    badge: 'Value One',
    title: 'Safety Before Revenue',
    bullets: [
      'Every consultation starts with an 8-point pre-payment emergency triage screen before Paystack checkout ever opens.',
      'Acute red flags — chest pain, breathing distress, stroke signs, seizures, or uncontrolled bleeding — halt booking at ₦0.',
      'Patients flagged as urgent immediately see direct Nigerian 112 and 767 ambulance dialers and nearest hospital guidance.',
      'We would rather lose a consultation fee than keep a critically ill patient waiting in a remote queue.',
    ],
  },
  {
    badge: 'Value Two',
    title: 'Radical Clinical Integrity',
    bullets: [
      'Every physician, mental health specialist, and partner facility clears manual regulatory vetting before going live.',
      'We verify active credentials across MDCN, CPCN/CASSON, NACP/NPA, IDN, PCN, MLSCN, RRBN, and HEFAMAA.',
      'Clinicians document encounters using structured SOAP notes and issue verifiable, stamped PDF e-prescriptions.',
      'No anonymous practitioners, no unverified chat screenshots, and no shortcuts around clinical accountability.',
    ],
  },
  {
    badge: 'Value Three',
    title: 'Privacy & Patient Dignity',
    bullets: [
      'All medical records, allergy vaults, and clinical images are encrypted under strict NDPA / NDPR data protection standards.',
      'Pharmacies and diagnostic labs only see role-scoped fulfillment orders via PAT-XXXX counter verification — never full histories.',
      'Mental health therapy notes remain permanently shielded and completely invisible to external partner facilities.',
      'Patients can seek help for sensitive conditions calmly from home without waiting-room stigma or overheard conversations.',
    ],
  },
  {
    badge: 'Value Four',
    title: 'Built for Everyday Nigerian Realities',
    bullets: [
      'Zero app downloads required — every triage step, call, and PDF download works natively inside modern mobile browsers.',
      'Consultation rooms degrade gracefully from HD Video to Audio-only or 3G Text Chat when local bandwidth fluctuates.',
      'Local Nigerian Naira checkout via Paystack and Flutterwave supports Verve/Mastercard/Visa, Bank Transfer, and USSD.',
      'Fair attendance rules protect both sides with a +1 hour grace window and 100% refund plus 5% credit on clinician no-shows.',
    ],
  },
];

const COMPARISON_ROWS = [
  {
    feature: 'Emergency screening',
    manga: '8-point safety gate halts red flags at ₦0 before payment',
    generic: 'Charges upfront before checking if you need an ER',
  },
  {
    feature: 'Medical history & allergies',
    manga: 'Portable vault pins allergies & genotype to every consult',
    generic: 'Repeat your history from scratch on every call',
  },
  {
    feature: 'Network & 3G resilience',
    manga: 'Browser room adapts cleanly across Video, Audio & Chat',
    generic: 'Heavy app downloads that drop on unstable 3G',
  },
  {
    feature: 'Prescriptions & lab orders',
    manga: 'MDCN-stamped PDFs + 1-input PAT-XXXX counter lookup',
    generic: 'Chat screenshots pharmacies struggle to verify',
  },
  {
    feature: 'Mental health privacy',
    manga: 'Protected 45-min scheduled slots & shielded therapy notes',
    generic: 'Rushed drop-in queues with unsegmented chat logs',
  },
  {
    feature: 'Payments & refund protection',
    manga: 'Local Naira rails + 100% refund & 5% credit on doctor no-show',
    generic: 'Foreign card billing or unclear dispute handling',
  },
];

const AUDIENCE_COLUMNS = [
  {
    title: 'Patients & Families',
    desc: 'Adults, parents, and caregivers seeking everyday primary care, chronic condition follow-ups, or confidential mental health therapy from any phone or laptop browser.',
    portal: 'marketing' as const,
    cta: 'Explore Patient Care',
    icon: HeartPulse,
    iconColor: 'text-[#0f3e17]',
    barTop: 'bg-gradient-to-b from-[#e1f4df] to-[#5ec27e]',
    barBottom: 'bg-gradient-to-b from-[#8fd9a4] to-[#eef9ec]',
  },
  {
    title: 'Doctors, Therapists & Locums',
    desc: 'MDCN-verified physicians, specialists, counsellors, clinical psychologists, dietitians, and locum doctors seeking flexible remote practice, structured SOAP EHR tools, and biweekly NUBAN payouts.',
    portal: 'doctor' as const,
    cta: 'Open Clinician Portal',
    icon: Stethoscope,
    iconColor: 'text-[#4865ff]',
    barTop: 'bg-gradient-to-b from-[#e4ecff] to-[#4865ff]',
    barBottom: 'bg-gradient-to-b from-[#7f95ff] to-[#eef2ff]',
  },
  {
    title: 'Pharmacies, Labs & Referral Hospitals',
    desc: 'PCN pharmacies, MLSCN diagnostic labs, RRBN radiology centers, and HEFAMAA referral hospitals fulfilling verified PAT-XXXX orders with zero POS hardware changes.',
    portal: 'partner' as const,
    cta: 'Open Partner Portal',
    icon: Building2,
    iconColor: 'text-[#ff643b]',
    barTop: 'bg-gradient-to-b from-[#ffe7de] to-[#ff643b]',
    barBottom: 'bg-gradient-to-b from-[#ff987d] to-[#fff2ed]',
  },
];

export function AboutMarketingView({
  activeSurface = 'marketing',
}: {
  activeSurface?: MarketingSurface;
}) {
  return (
    <div className="w-full">
      {/* 1. Hero (Text + Description + Full-Width 16-Image Bento Collage) */}
      <section className="w-full bg-white pt-32 sm:pt-44 pb-12 sm:pb-16 border-b border-[#efeeeb]">
        <div className="max-w-5xl mx-auto px-4 md:px-8 flex flex-col items-center text-center space-y-6 sm:space-y-8">
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-[58px] text-[#080331] font-normal leading-[1.04] tracking-[-0.03em]">
            Building safe, dignified healthcare access for every home in Nigeria.
          </h1>
          <p className="text-base sm:text-lg text-[#5a5c63] leading-relaxed max-w-2xl">
            Manga Healthcare was created to bridge the gap between Nigerians and trusted medical professionals, combining instant or scheduled remote consultations, structured medical records, and seamless local prescription fulfillment.
          </p>
        </div>

        {/* Full-Width Bento Image Collage (16 verified light & dark skin African & Afro-Caribbean photos) */}
        <div className="w-full px-2 sm:px-4 lg:px-6 mt-12 sm:mt-16">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 auto-rows-[150px] sm:auto-rows-[180px] lg:auto-rows-[190px] gap-2.5 sm:gap-3.5">
            {ABOUT_COLLAGE_TILES.map((tile) => (
              <div
                key={tile.src}
                className={`group relative overflow-hidden rounded-2xl bg-[#f1ede4] ${tile.span}`}
              >
                <img
                  src={tile.src}
                  alt={tile.alt}
                  loading="lazy"
                  className={`w-full h-full object-cover ${tile.objectPos ?? 'object-center'} transition-transform duration-700 ease-out group-hover:scale-[1.04]`}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Why We Built Manga Healthcare */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 py-16 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14">
          <div className="lg:col-span-6 space-y-20">
            <span className="text-sm font-semibold uppercase text-[#0f3e17] block">
              Why We Built Manga Healthcare
            </span>
            <div className="lg:col-span-6 bg-white/65 p-5 sm:p-8 border-l-3 border-[#ff3b64]/65 shadow-[0_14px_36px_rgba(75,68,57,0.06)] space-y-6">
              <blockquote className="font-serif text-lg sm:text-[26px] text-[#080331] font-normal leading-[1.28] tracking-[-0.015em]">
                “Great telemedicine never competes with emergency rooms. It screens out danger early, listens calmly even over low bandwidth, and leaves patients with verifiable prescriptions.”
              </blockquote>
              <div className="text-xs text-[#5a5c63] pt-1">
                <strong className="text-[#080331] block text-sm">Dr. Precious David-Okoro</strong>
                <span>Founder &amp; Clinical Lead, Manga Healthcare</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-8">
            <h2 className="font-serif text-xl sm:text-3xl lg:text-4xl text-[#080331] font-normal leading-[1.08] tracking-[-0.025em]">
              Closing the gap between crowded waiting rooms and fragmented online advice
            </h2>
            <p className="text-sm sm:text-base text-[#5a5c63] leading-relaxed">
              Across Nigeria, families lose hours commuting and waiting in congested clinics for everyday illnesses, prescription renewals, or follow-up questions, while distance and stigma keep too many people away from confidential mental health care.
            </p>
            <p className="text-sm sm:text-base text-[#5a5c63] leading-relaxed">
              Generic video apps were not built to solve that safely: they drop on 3G networks, charge patients before checking for emergencies, and hand out unverified chat messages instead of structured clinical documentation. We built Manga Healthcare to close the full loop calmly and responsibly.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Mission & Vision Statement */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 pb-16 sm:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-stretch py-16 border-t border-[#222326]/25">
          <article className="text-[#080331] flex flex-col justify-between gap-10">
            <div className="flex items-center justify-between gap-3">
              <span className="font-sans text-xl sm:text-2xl font-semibold text-[#080331] ">
                Our Mission
              </span>
            </div>
            <p className="font-normal text-xl leading-[1.35] tracking-[0.025rem] text-[#222326]/75">
              To put licensed, empathetic medical and behavioral healthcare within reach of every Nigerian browser, safeguarded by uncompromising emergency triage, verifiable clinical records, and trusted local fulfillment.
            </p>
          </article>

          <article className="text-[#080331] flex flex-col justify-between gap-12">
            <div className="flex items-center justify-between gap-3">
              <span className="font-sans text-xl sm:text-2xl font-semibold text-[#080331]">
                Our Vision
              </span>
            </div>
            <p className="text-xl font-normal leading-[1.35] tracking-[0.025rem] text-[#222326]/75">
              A connected African health ecosystem where geography, bandwidth, or clinic queues never stand between a patient and timely, dignified care, and where every clinician practices with structured tools and predictable livelihoods.
            </p>
          </article>
        </div>
      </section>

      {/* 4. Values — OhMD About "Values" Sticky Vertical Card Stack */}
      <section className="w-full bg-[#f7f5f2] py-20 sm:py-28 px-4 md:px-8 border-y border-[#e6e3dc]">
        <div className="max-w-[720px] mx-auto flex flex-col items-center gap-10 sm:gap-12">
          <div className="flex flex-col items-center text-center gap-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-white border border-[#e0ddd9] px-3.5 py-1.5 text-xs font-medium text-[#3a554a] shadow-2xs">
              <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                <span className="w-1.5 h-1.5 rounded-full bg-[#3a554a]" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#8ab39e]" />
              </span>
              <span>Values</span>
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[44px] text-[#061b12] font-normal leading-[1.08] tracking-[-0.025em]">
              Principles that guide every clinical and engineering decision
            </h2>
          </div>

          <div className="w-full flex flex-col gap-6">
            {OHMD_VALUES.map((val, idx) => {
              const topOffsets = ['top-[96px]', 'top-[116px]', 'top-[136px]', 'top-[156px]'];
              return (
                <article
                  key={val.badge}
                  className={`sticky ${topOffsets[idx] ?? 'top-[120px]'} w-full rounded-[24px] border border-[#e0ddd9] p-7 sm:p-10 flex flex-col items-start gap-7 sm:gap-9 shadow-[0_12px_30px_rgba(75,68,57,0.05)]`}
                  style={{
                    background:
                      'linear-gradient(180deg, rgb(240, 237, 233) 0%, rgb(245, 243, 240) 100%)',
                  }}
                >
                  <span className="rounded-full bg-[#3a554a] text-white text-xs font-medium px-3.5 py-1.5">
                    {val.badge}
                  </span>

                  <div className="space-y-4 w-full">
                    <h3 className="font-serif text-2xl sm:text-[30px] text-[#061b12] font-normal leading-tight">
                      {val.title}
                    </h3>
                    <ul className="list-disc pl-5 space-y-2 text-sm sm:text-[15px] text-[#5e615f] leading-relaxed">
                      {val.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. What Makes Us Different — Braiding Palace Comparison Table */}
      <section className="w-full bg-white py-20 lg:py-28 px-4 md:px-8">
        <div className="max-w-7xl mx-auto flex flex-col items-start gap-10 lg:gap-12">
          <div className="max-w-[840px] flex flex-col gap-3.5">
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0f3e17]">
              What Makes Us Different
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[44px] text-[#080331] font-normal leading-[1.08] tracking-[-0.025em]">
              Manga Healthcare vs. generic telehealth apps
            </h2>
            <p className="text-base sm:text-lg text-[#5a5c63] leading-relaxed">
              Here is what actually changes when emergency triage, portable clinical records, and local pharmacy and lab verification work together.
            </p>
          </div>

          {/* Desktop 3-column comparison table */}
          <table className="hidden md:table w-full table-fixed overflow-hidden rounded-xl bg-[#fcfcfc] text-base lg:text-[17px] leading-[26px] text-[#080331] outline outline-1 -outline-offset-1 outline-[#e4e2db]">
            <colgroup>
              <col className="w-[32%]" />
              <col />
              <col />
            </colgroup>
            <thead>
              <tr className="h-[86px] border-b border-[#e4e2db]">
                <td />
                <th
                  scope="col"
                  className="px-6 pb-7 pt-8 text-center font-semibold bg-[#eef8ec] text-[#0a3922]"
                >
                  Manga Healthcare
                </th>
                <th
                  scope="col"
                  className="px-6 pb-7 pt-8 text-center font-medium text-[#5a5c63]"
                >
                  Generic video &amp; chat apps
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature} className="border-b border-[#e4e2db] last:border-b-0">
                  <th
                    scope="row"
                    className="py-6 pl-6 lg:pl-10 pr-6 text-left font-medium text-[#080331]"
                  >
                    {row.feature}
                  </th>
                  <td className="px-6 py-6 text-center bg-[#eef8ec] text-[#080331]">
                    {row.manga}
                  </td>
                  <td className="px-6 py-6 text-center text-[#63656b]">
                    {row.generic}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Mobile stacked comparison cards */}
          <ul className="flex w-full flex-col gap-3 md:hidden">
            {COMPARISON_ROWS.map((row) => (
              <li
                key={row.feature}
                className="overflow-hidden rounded-xl border border-[#e4e2db] bg-[#fcfcfc]"
              >
                <div className="px-4 py-3 text-sm font-semibold text-[#080331] border-b border-[#e4e2db]">
                  {row.feature}
                </div>
                <div className="px-4 py-3.5 bg-[#eef8ec] border-b border-[#e4e2db]">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0a3922] block mb-1">
                    Manga Healthcare
                  </span>
                  <p className="text-sm text-[#080331] leading-snug">{row.manga}</p>
                </div>
                <div className="px-4 py-3.5 bg-white">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#747679] block mb-1">
                    Generic video &amp; chat apps
                  </span>
                  <p className="text-sm text-[#63656b] leading-snug">{row.generic}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 6. Who Can Use Manga Healthcare — Refold AI "Our Values" Architectural Grid */}
      <section className="w-full">
        {/* Top framed header band */}
        <div className="w-full px-4 sm:px-10 lg:px-20 border-t border-b border-[#e4e1d9] bg-[#fbfaf7]">
          <div className="max-w-7xl mx-auto border-x border-[#e4e1d9] py-14 sm:py-20 px-6 flex flex-col items-center justify-center text-center gap-3">
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0f3e17]">
              Who Can Use Manga Healthcare
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[44px] text-[#080331] font-normal leading-[1.08] tracking-[-0.025em] max-w-3xl">
              One connected platform serving three groups across Nigeria.
            </h2>
          </div>
        </div>

        {/* Middle framed 3-column architectural grid with Refold right-edge gradient bars */}
        <div className="w-full px-4 sm:px-10 lg:px-20 border-b border-[#e4e1d9] bg-white mb-16 sm:mb-24 ">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 border-x border-[#e4e1d9]">
            {AUDIENCE_COLUMNS.map((col) => {
              const Icon = col.icon;
              return (
                <article
                  key={col.title}
                  className="flex justify-between items-stretch border-b lg:border-b-0 lg:border-r last:border-b-0 lg:last:border-r-0 border-[#e4e1d9] min-h-[290px] sm:min-h-[320px]"
                >
                  <div className="flex flex-col justify-between gap-10 w-full py-8 pl-7 sm:pl-8 pr-5">
                    <span
                      className={`w-11 h-11 rounded-xl border border-[#e4e1d9] bg-[#fbfaf7] flex items-center justify-center ${col.iconColor}`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>

                    <div className="space-y-3">
                      <h3 className="text-xl font-semibold text-[#080331] leading-snug">
                        {col.title}
                      </h3>
                      <p className="text-sm text-[#5a5c63] leading-relaxed">
                        {col.desc}
                      </p>
                      <div className="pt-1">
                        <PortalLink
                          portal={col.portal}
                          path="/"
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0a3922] hover:underline"
                        >
                          <span>{col.cta}</span>
                          <ArrowRight className="w-4 h-4" />
                        </PortalLink>
                      </div>
                    </div>
                  </div>

                  {/* Signature Refold right-edge vertical split gradient bar */}
                  <div className="flex flex-col w-5 sm:w-6 shrink-0" aria-hidden="true">
                    <div className={`h-[58%] ${col.barTop}`} />
                    <div className={`h-[42%] ${col.barBottom}`} />
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Bottom framed spacer rail */}
        {/* <div className="w-full px-4 sm:px-10 lg:px-20 mb-16 sm:mb-24 border-b border-[#e4e1d9]">
          <div className="max-w-7xl mx-auto h-10 sm:h-14 border-x border-[#e4e1d9]" />
        </div> */}
      </section>

      {/* 7. CTA to Join Our Team (links to /careers) */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 pb-24">
        <div className="bg-white rounded-xl p-8 sm:p-14 border border-[#e6e3dc] shadow-[0_16px_40px_rgba(75,68,57,0.07)] flex flex-col lg:items-center justify-between gap-16">
          <div className="space-y-3 max-w-3xl text-center">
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
          </div>
        </div>
      </section>
    </div>
  );
}
