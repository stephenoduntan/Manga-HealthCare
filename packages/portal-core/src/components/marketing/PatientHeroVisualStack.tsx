import React from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Globe,
  Image as ImageIcon,
  MessageSquare,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Video,
} from 'lucide-react';

/**
 * OhMD + Doxy.me + Begun assimilated layered UI composition.
 * Uses pure HTML/CSS/SVG tokens (no heavy hero photos) for 3G Nigerian resilience.
 */
export function PatientHeroVisualStack() {
  return (
    <div
      aria-label="Manga Healthcare consultation room, clinical photo attachment, and e-prescription preview"
      className="relative rounded-[32px] bg-gradient-to-br from-[#b6ced5]/85 via-[#e1f4df] to-[#b1dbb8]/75 p-5 sm:p-7 border border-[#0f3e17]/10 shadow-[0_24px_48px_rgba(75,68,57,0.10)] space-y-4"
    >
      {/* Top Floating Chrome Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="inline-flex items-center gap-2 bg-white/90 px-3 py-1 rounded-full text-[11px] font-semibold text-[#080331] shadow-xs">
          <Globe className="w-3.5 h-3.5 text-[#4865ff]" />
          <span>Browser-Ready • Zero App Download</span>
        </div>
        <div className="inline-flex items-center gap-1.5 bg-[#0a3922] text-[#e1f4df] px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-[#31ce01]" />
          Live Care Session
        </div>
      </div>

      {/* Card 1: Main Floating Paper White Consultation Thread (OhMD framing) */}
      <div className="bg-white rounded-[24px] p-5 border border-[#efeeeb] shadow-[0_12px_28px_rgba(75,68,57,0.08)] space-y-4">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#efeeeb]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#0a3922] text-[#e1f4df] flex items-center justify-center font-serif text-base shrink-0">
              AB
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <strong className="text-xs sm:text-sm text-[#080331]">
                  Dr. Amina Bello
                </strong>
                <ShieldCheck className="w-3.5 h-3.5 text-[#31ce01] shrink-0" />
              </div>
              <span className="text-[11px] text-[#747679] block">
                General Practitioner • MDCN-64129
              </span>
            </div>
          </div>

          {/* Seamless Video / Audio / Chat switcher badge (Doxy.me + low bandwidth) */}
          <div className="hidden sm:flex items-center gap-1 bg-[#f8f3eb] p-1 rounded-full border border-[#efeeeb] text-[10px] font-semibold">
            <span className="px-2.5 py-1 rounded-full bg-white text-[#080331] shadow-2xs inline-flex items-center gap-1">
              <Video className="w-3 h-3 text-[#4865ff]" /> Video
            </span>
            <span className="px-2 py-1 text-[#747679] inline-flex items-center gap-1">
              <Phone className="w-3 h-3" /> Audio
            </span>
            <span className="px-2 py-1 text-[#747679] inline-flex items-center gap-1">
              <MessageSquare className="w-3 h-3" /> Chat
            </span>
          </div>
        </div>

        {/* Conversational Messages + Rash Photo Preview */}
        <div className="space-y-2.5 text-xs">
          <div className="bg-[#f8f3eb] text-[#080331] rounded-2xl rounded-tl-sm px-3.5 py-2.5 max-w-[90%] leading-relaxed">
            Hello Tunde — I reviewed your bio-data and allergy note before joining. Can you upload a clear photo of the forearm rash?
          </div>

          <div className="flex justify-end">
            <div className="bg-[#ebf0f8] border border-[#4865ff]/20 text-[#080331] rounded-2xl rounded-tr-sm px-3.5 py-2.5 max-w-[88%] space-y-1.5">
              <div className="flex items-center gap-2 font-medium text-[#4865ff]">
                <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="font-mono text-[11px]">skin-rash-photo.jpg</span>
                <span className="text-[10px] bg-white px-2 py-0.5 rounded-full text-[#0f3e17]">
                  Uploaded
                </span>
              </div>
              <p className="text-[#222326]/90 leading-relaxed">
                Attached here, Doctor. Mild itching since Tuesday — no difficulty breathing.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Asymmetric 2-Card Layer: Allergy Context Pill + Signed PDF E-Prescription */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
        <div className="sm:col-span-5 bg-white/95 rounded-[20px] p-4 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-2">
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#ff643b] bg-[#ffede8] px-2.5 py-0.5 rounded-full">
            <ShieldAlert className="w-3 h-3" /> Allergy Checked
          </span>
          <p className="text-xs font-semibold text-[#080331]">
            Penicillin (Severe) flagged
          </p>
          <p className="text-[11px] text-[#747679] leading-snug">
            Pre-loaded from your intake vault so prescriptions stay safe.
          </p>
        </div>

        <div className="sm:col-span-7 bg-[#0a3922] text-white rounded-[20px] p-4 shadow-[0_12px_24px_rgba(10,57,34,0.22)] flex flex-col justify-between space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#b1dbb8]">
              <FileText className="w-3.5 h-3.5" /> Signed PDF E-Prescription
            </span>
            <Download className="w-3.5 h-3.5 text-[#e1f4df]" />
          </div>
          <div>
            <strong className="font-serif text-base font-normal text-white block">
              Cetirizine 10mg + Hydrocortisone 1%
            </strong>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-[#d2f2e3]">
              <span className="font-mono bg-white/10 px-2 py-0.5 rounded">PAT-48291</span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-[#31ce01]" /> Ready for partner pharmacy
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
