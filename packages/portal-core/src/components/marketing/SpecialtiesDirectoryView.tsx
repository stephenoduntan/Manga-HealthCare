import React from 'react';
import Link from 'next/link';
import {
  Activity,
  Apple,
  ArrowUpRight,
  Baby,
  Brain,
  Building2,
  Droplets,
  Ear,
  Flame,
  FlaskConical,
  Flower2,
  HeartHandshake,
  HeartPulse,
  Hospital,
  Pill,
  Ribbon,
  Scan,
  Smile,
  Sparkles,
  Stethoscope,
  Sun,
  Users,
} from 'lucide-react';
import {
  CLINICIAN_SPECIALTY_SECTIONS,
  PARTNER_SPECIALTIES,
  type SpecialtyCatalogItem,
} from '@manga/portal-core/data/marketingCatalog';
import { PartnerWorkspacePreviewMockup } from './ProductScreenMockup';
import { SpecialtyCareWorkspaceMockup } from './SpecialtyDetailInteractive';

const ICON_MAP: Record<
  string,
  { icon: React.ComponentType<{ className?: string }>; tileBg: string }
> = {
  brain: {
    icon: Brain,
    tileBg: 'bg-[#5E33E1]/10 border-[#5E33E1]/25 text-[#5E33E1]',
  },
  'heart-handshake': {
    icon: HeartHandshake,
    tileBg: 'bg-[#EA2A50]/10 border-[#EA2A50]/25 text-[#EA2A50]',
  },
  sparkles: {
    icon: Sparkles,
    tileBg: 'bg-[#2B7AE9]/10 border-[#2B7AE9]/25 text-[#2B7AE9]',
  },
  'heart-pulse': {
    icon: HeartPulse,
    tileBg: 'bg-[#ffede8] border-[#ff643b]/25 text-[#ff643b]',
  },
  baby: {
    icon: Baby,
    tileBg: 'bg-[#09B973]/10 border-[#09B973]/25 text-[#09B973]',
  },
  ear: {
    icon: Ear,
    tileBg: 'bg-[#D85F03]/10 border-[#D85F03]/25 text-[#D85F03]',
  },
  stethoscope: {
    icon: Stethoscope,
    tileBg: 'bg-[#006F45]/10 border-[#006F45]/25 text-[#006F45]',
  },
  smile: {
    icon: Smile,
    tileBg: 'bg-[#2B7AE9]/10 border-[#2B7AE9]/25 text-[#2B7AE9]',
  },
  apple: {
    icon: Apple,
    tileBg: 'bg-[#4FD043]/10 border-[#4FD043]/25 text-[#4FD043]',
  },
  users: {
    icon: Users,
    tileBg: 'bg-[#B8CB10]/10 border-[#B8CB10]/25 text-[#8c9a0d]',
  },
  activity: {
    icon: Activity,
    tileBg: 'bg-[#5E33E1]/10 border-[#5E33E1]/25 text-[#5E33E1]',
  },
  flower: {
    icon: Flower2,
    tileBg: 'bg-[#EA2A50]/10 border-[#EA2A50]/25 text-[#EA2A50]',
  },
  flame: {
    icon: Flame,
    tileBg: 'bg-[#ffede8] border-[#ff643b]/25 text-[#ff643b]',
  },
  droplets: {
    icon: Droplets,
    tileBg: 'bg-[#2B7AE9]/10 border-[#2B7AE9]/25 text-[#2B7AE9]',
  },
  sun: {
    icon: Sun,
    tileBg: 'bg-[#D85F03]/10 border-[#D85F03]/25 text-[#D85F03]',
  },
  pill: {
    icon: Pill,
    tileBg: 'bg-[#09B973]/10 border-[#09B973]/25 text-[#09B973]',
  },
  ribbon: {
    icon: Ribbon,
    tileBg: 'bg-[#0a3922]/10 border-[#0a3922]/25 text-[#0a3922]',
  },
  flask: {
    icon: FlaskConical,
    tileBg: 'bg-[#2B7AE9]/10 border-[#2B7AE9]/25 text-[#2B7AE9]',
  },
  scan: {
    icon: Scan,
    tileBg: 'bg-[#5E33E1]/10 border-[#5E33E1]/25 text-[#5E33E1]',
  },
  hospital: {
    icon: Hospital,
    tileBg: 'bg-[#ffede8] border-[#ff643b]/25 text-[#ff643b]',
  },
};

function SpecialtyDirectoryCard({ item }: { item: SpecialtyCatalogItem }) {
  const iconMeta = ICON_MAP[item.iconName] || {
    icon: item.category === 'partner' ? Building2 : Stethoscope,
    tileBg: 'bg-[#e1f4df] border-[#b1dbb8] text-[#0f3e17]',
  };
  const Icon = iconMeta.icon;

  return (
    <Link
      href={`/specialties/${item.slug}`}
      className="group bg-white rounded-xl p-4 sm:p-5 border border-[#efeeeb] hover:border-[#0a3922]/30 shadow-[0_6px_20px_rgba(75,68,57,0.05)] hover:shadow-[0_14px_32px_rgba(75,68,57,0.10)] hover:-translate-y-0.5 transition-all duration-300 flex items-start gap-4"
    >
      <div
        className={`w-16 h-16 rounded-lg shrink-0 flex items-center justify-center border transition-transform duration-300 group-hover:scale-105 ${iconMeta.tileBg}`}
      >
        <Icon className="w-7 h-7" />
      </div>

      <div className="flex-1 min-w-0 space-y-1 pt-0.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-sans text-[17px] font-semibold tracking-[-0.02em] text-[#080331] group-hover:text-[#0a3922] transition-colors leading-snug">
            {item.shortTitle}
          </h3>
          <ArrowUpRight className="w-4 h-4 text-[#747679] opacity-60 group-hover:opacity-100 group-hover:text-[#ff643b] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
        </div>
        <p className="text-[13.5px] text-[#5e5e5e] leading-[1.45] line-clamp-2">
          {item.tagline}
        </p>
      </div>
    </Link>
  );
}

export function SpecialtiesDirectoryView({
  viewerSurface,
}: {
  viewerSurface: 'marketing' | 'doctor' | 'partner';
}) {
  const isPartner = viewerSurface === 'partner';

  return (
    <div className="w-full">
      {/* 1. White Editorial Hero + Populated Workspace Preview (matches Products Overview) */}
      <section className="w-full pt-24 sm:pt-40 pb-16 sm:pb-20 px-4 md:px-8">
        <div className="max-w-7xl flex flex-col items-center mx-auto space-y-12 sm:space-y-16">
          <div className="max-w-4xl mx-auto text-center space-y-5">
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[58px] text-[#080331] font-normal leading-[1.05] tracking-[-0.03em]">
              {viewerSurface === 'doctor'
                ? 'Clinical specialties you can practice on Manga Healthcare.'
                : viewerSurface === 'partner'
                ? 'Accredited partner facility categories connected to Patient IDs.'
                : 'Specialized medical and behavioral care from licensed clinicians.'}
            </h1>
            <p className="text-base sm:text-lg text-[#5a5c63] max-w-2xl mx-auto leading-relaxed">
              {viewerSurface === 'doctor'
                ? 'Select your regulatory specialty during onboarding—our platform aligns verification credentials, slot structure, and SOAP scoping automatically.'
                : viewerSurface === 'partner'
                ? 'Each facility type unlocks a strictly scoped counter view of Patient ID (PAT-XXXX) records aligned with PCN, MLSCN, RRBN, or State MoH / HEFAMAA rules.'
                : 'Explore verified clinicians across Mental & Behavioral Health and Medical specialties, every consultation begins with pre-payment safety triage and structured care continuity.'}
            </p>
          </div>

          {/* <div className="w-full max-w-5xl p-2.5 rounded-2xl bg-[#747679]/10">
            {isPartner ? <PartnerWorkspacePreviewMockup /> : <SpecialtyCareWorkspaceMockup />}
          </div> */}
        </div>
      </section>

      {/* 2. Doxy.me-Style Sectionalized Specialty Listings (No Pricing Outlined) */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 pb-24 space-y-10 sm:space-y-12">
        {!isPartner ? (
          CLINICIAN_SPECIALTY_SECTIONS.map((section) => (
            <section
              key={section.key}
              aria-labelledby={`specialty-section-${section.key}`}
              className="space-y-10 sm:space-y-12"
            >
              {/* <div className="flex flex-col md:flex-row md:justify-between md:items-end space-y-3 gap-6">
                <h2
                  id={`specialty-section-${section.key}`}
                  className="font-serif text-3xl sm:text-4xl lg:text-[42px] text-[#080331] font-normal leading-[1.08] tracking-[-0.03em]"
                >
                  {section.title}
                </h2>
                <p className="text-sm sm:text-base text-[#5a5c63] leading-relaxed max-w-xl">
                  {section.subtitle}
                </p>
              </div> */}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7">
                {section.items.map((item) => (
                  <SpecialtyDirectoryCard key={item.slug} item={item} />
                ))}
              </div>
            </section>
          ))
        ) : (
          <section
            aria-labelledby="specialty-section-partners"
            className="space-y-10 sm:space-y-12"
          >
            <div className="flex flex-col md:flex-row md:justify-between md:items-end space-y-3 gap-6">
              <h2
                id="specialty-section-partners"
                className="font-serif text-3xl sm:text-4xl lg:text-[42px] text-[#080331] font-normal leading-[1.08] tracking-[-0.03em]"
              >
                Partner Facility Categories
              </h2>
              <p className="text-sm sm:text-base text-[#5a5c63] leading-relaxed max-w-xl">
                Accredited pharmacies, diagnostic labs, radiology centers, and referral hospitals connected via PAT-XXXX.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7">
              {PARTNER_SPECIALTIES.map((item) => (
                <SpecialtyDirectoryCard key={item.slug} item={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
