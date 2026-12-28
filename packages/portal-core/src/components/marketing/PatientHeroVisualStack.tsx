import React from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  Download,
  FileText,
  Image as ImageIcon,
  MessageSquare,
  Phone,
  ShieldCheck,
  Video,
} from 'lucide-react';

function AllergyVaultCard({ className = '' }: { className?: string }) {
  return (
    <div
      className={`bg-[#0b1912]/10 backdrop-blur-sm rounded-xl p-4 border border-white/10 shadow-[0_18px_40px_rgba(0,0,0,0.15)] space-y-2 ${className}`}
    >
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#ff643b] bg-[#ffede8] px-2.5 py-0.5 rounded-full">
        Allergy Checked
      </span>
      <p className="text-xs font-semibold text-white">Penicillin (Severe) flagged</p>
      <p className="text-[11px] text-[#b4c0c6] leading-snug">
        Pre-loaded from your intake vault so prescriptions stay safe.
      </p>
    </div>
  );
}

function SessionModesCard({ className = '' }: { className?: string }) {
  return (
    <div
      className={`bg-[#0b1912]/10 backdrop-blur-sm rounded-xl p-4 border border-white/10 shadow-[0_18px_40px_rgba(0,0,0,0.15)] space-y-3 ${className}`}
    >
      <div className="flex items-center gap-1 bg-white/10 p-1 rounded-full border border-white/10 text-[10px] font-semibold w-fit">
        <span className="px-2.5 py-1 rounded-full bg-white text-[#080331] inline-flex items-center gap-1">
          <Video className="w-3 h-3 text-[#4865ff]" /> Video
        </span>
        <span className="px-2 py-1 text-[#e8ecea] inline-flex items-center gap-1">
          <Phone className="w-3 h-3" /> Audio
        </span>
        <span className="px-2 py-1 text-[#e8ecea] inline-flex items-center gap-1">
          <MessageSquare className="w-3 h-3" /> Chat
        </span>
      </div>
      <div className="flex items-start gap-2 text-[11px] text-[#d2f2e3] leading-snug">
        <ShieldCheck className="w-4 h-4 text-[#31ce01] shrink-0 mt-0.5" />
        <span>
          <strong className="text-white block">8-Point Emergency Gate Cleared</strong>
          ₦0 halt protection &amp; direct 112 routing prior to payment.
        </span>
      </div>
    </div>
  );
}

function ConsultationThreadCard({ className = '' }: { className?: string }) {
  return (
    <div
      className={`bg-[#0c1c14]/10 backdrop-blur-sm rounded-xl p-4 sm:p-5 border border-white/15 shadow-[0_22px_48px_rgba(0,0,0,0.15)] space-y-3.5 ${className}`}
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
        <div>
          <div className="flex items-center gap-1.5">
            <strong className="text-xs sm:text-sm text-[#f2f4f8]">
              Dr. Amina Chika Adesina
            </strong>
            <BadgeCheck className="w-3.5 h-3.5 text-[#31ce01] shrink-0" />
          </div>
          <span className="text-[11px] text-[#9aa8ae] block">
            General Practitioner • MDCN-64129
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#d2f2e3] bg-white/10 px-2.5 py-1 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-[#31ce01]" />
          Live
        </span>
      </div>

      <div className="space-y-2 text-[11px] sm:text-xs">
        <div className="bg-[#f8f3eb] text-[#080331] rounded-xl rounded-tl-sm px-3 py-2 max-w-[92%] leading-relaxed">
          Hello Tunde, <br/> I reviewed your bio-data and allergy note. Can you share a clear photo of the forearm rash?
        </div>

        <div className="flex justify-end">
          <div className="bg-[#ebf0f8] border border-[#4865ff]/25 text-[#080331] rounded-xl rounded-tr-sm px-3 py-2 max-w-[90%] space-y-1">
            <div className="flex items-center gap-1.5 font-medium text-[#4865ff]">
              <ImageIcon className="w-3 h-3 shrink-0" />
              <span className="font-mono text-[10px]">skin-rash-photo.jpg</span>
              {/* <span className="text-[9px] bg-white px-1.5 py-0.5 rounded-full text-[#0f3e17]">
                Uploaded
              </span> */}
            </div>
            <p className="text-[#222326]/90 leading-snug">
              Attached here, Doctor. Mild itching since Tuesday.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function PrescriptionCard({ className = '' }: { className?: string }) {
  return (
    <div
      className={`bg-[#0a3922]/10 backdrop-blur-sm text-white rounded-xl p-4 sm:p-5 border border-[#b1dbb8]/10 shadow-[0_22px_48px_rgba(0,0,0,0.15)] flex flex-col justify-between space-y-2.5 ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#b1dbb8]">
          <FileText className="w-3.5 h-3.5" /> Signed PDF E-Prescription
        </span>
        <Download className="w-3.5 h-3.5 text-[#e1f4df]" />
      </div>
      <div>
        <strong className="font-serif text-base sm:text-lg font-normal text-white block">
          Cetirizine 10mg + Hydrocortisone 1%
        </strong>
        <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-[#d2f2e3]">
          <span className="font-mono bg-white/15 px-2 py-0.5 rounded">PAT-48291</span>
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-[#31ce01]" /> Ready for partner pharmacy
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Scattered clinical UI cards layered behind centered hero typography on desktop (`z-10`),
 * and stacked neatly in a responsive grid below the CTA on mobile/tablet (`< lg`).
 */
export function PatientHeroScatteredCards({
  variant = 'desktop-scattered',
}: {
  variant?: 'desktop-scattered' | 'mobile-grid';
}) {
  if (variant === 'mobile-grid') {
    return (
      <div
        aria-label="Manga Healthcare consultation room, allergy alert, session modes, and e-prescription previews"
        className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-12 max-w-2xl mx-auto px-4"
      >
        <ConsultationThreadCard className="sm:col-span-2" />
        <AllergyVaultCard />
        <SessionModesCard />
        <PrescriptionCard className="sm:col-span-2" />
      </div>
    );
  }

  return (
    <div
      aria-label="Manga Healthcare scattered clinical UI previews"
      className="relative w-full h-full pointer-events-none"
    >
      <AllergyVaultCard className="pointer-events-auto lg:absolute lg:left-5 xl:left-12 lg:top-28 lg:w-[255px] xl:w-[285px] lg:-rotate-2 hover:rotate-0 transition-transform duration-300" />
      <SessionModesCard className="pointer-events-auto lg:absolute lg:right-5 xl:right-12 lg:top-28 lg:w-[270px] xl:w-[300px] lg:rotate-2 hover:rotate-0 transition-transform duration-300" />
      <ConsultationThreadCard className="pointer-events-auto lg:absolute lg:left-5 xl:left-12 lg:bottom-12 lg:w-[330px] xl:w-[385px] lg:rotate-1 hover:rotate-0 transition-transform duration-300" />
      <PrescriptionCard className="pointer-events-auto lg:absolute lg:right-5 xl:right-12 lg:bottom-14 lg:w-[300px] xl:w-[345px] lg:-rotate-1 hover:rotate-0 transition-transform duration-300" />
    </div>
  );
}

export function PatientHeroVisualStack() {
  return <PatientHeroScatteredCards variant="mobile-grid" />;
}
