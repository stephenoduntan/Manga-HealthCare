import React from 'react';
import {
  ArrowRight,
  Bell,
  Clock,
  FileText,
  FlaskConical,
  HeartPulse,
  QrCode,
  ShieldAlert,
  Smartphone,
  Video,
} from 'lucide-react';
import { MarketingPageShell } from '@manga/portal-core/components/ecosystem/EcosystemChrome';
import { PatientCareMockup } from '@manga/portal-core/components/marketing/ProductScreenMockup';
import { TrackedLink } from '@manga/portal-core/components/marketing/TrackedLink';
import { PortalLink } from '@manga/portal-core/components/ecosystem/PortalLink';
import { buildMarketingMetadata } from '@manga/portal-core/lib/seo';

export const metadata = buildMarketingMetadata({
  surface: 'marketing',
  path: '/features',
  title: 'Platform Features — Bio-Data Vault, Video/Chat & PDF E-Prescriptions',
  description:
    'Explore Manga Healthcare patient capabilities: 8-point emergency triage, structured blood group & allergy vault, clinical photo upload, PDF e-prescriptions, lab referrals, and PAT-XXXX pharmacy lookup.',
});

export default function PatientFeaturesPage() {
  const features = [
    {
      icon: ShieldAlert,
      badge: 'Safety Gate',
      title: 'Mandatory 8-Symptom Emergency Triage',
      desc: 'Screens 8 acute red flags and clarifying free-text before payment, immediately halting unsafe remote bookings and presenting 112 / 767 ambulance dialers + nearest emergency lines by Nigerian State.',
    },
    {
      icon: HeartPulse,
      badge: 'Bio-Data Vault',
      title: 'Blood Group, Genotype & Categorized Allergies',
      desc: 'Store biological sex, blood group (A+ to O-), genotype (AA, AS, SS, AC), chronic conditions, current medications, surgical history, and Drug/Food/Environmental allergies with severity levels so clinicians never miss contraindications.',
    },
    {
      icon: Video,
      badge: 'Low-Data Resilient',
      title: 'Video, Audio & 3G Chat + Clinical Photo Uploads',
      desc: 'Consult over encrypted WebRTC video or switch smoothly to audio or WebSocket text chat on slower connections—and attach clear skin rash photos or paper lab slips inside the room.',
    },
    {
      icon: FileText,
      badge: 'Verifiable PDF',
      title: 'Structured SOAP Summaries & PDF E-Prescriptions',
      desc: 'Access Chief Complaint, HPI, Assessment, and Plan notes alongside a downloadable, MDCN-stamped PDF E-Prescription linked permanently to your visit timeline.',
    },
    {
      icon: FlaskConical,
      badge: 'Last-Mile Care',
      title: 'Lab Orders, Referrals & PAT-XXXX Fulfillment',
      desc: 'Present your Patient ID (PAT-XXXX) at any accredited Manga pharmacy, diagnostic lab, radiology centre, or referral hospital for consent-verified retrieval without paper clutter.',
    },
    {
      icon: Clock,
      badge: 'Session & Follow-Up',
      title: '45m/5m Reminders, Closing Timers & Follow-Up Prompts',
      desc: 'Stay on track with 45-minute and 5-minute pre-session notifications, live 10m/5m/30s in-session closing alerts, and one-tap post-consultation follow-up rebooking.',
    },
  ];

  return (
    <MarketingPageShell activeSurface="marketing">
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-12 space-y-12">
        <div className="max-w-3xl space-y-3">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1 rounded-full border border-[#b1dbb8]">
            PATIENT PLATFORM FEATURES
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#080331] font-normal leading-tight">
            Clinical capabilities built for safety, clarity, and low-bandwidth access.
          </h1>
          <p className="text-sm sm:text-base text-[#747679] leading-relaxed">
            Every workflow below is actively enforced across our web portal and NestJS clinical backend—no unbuilt gimmicks, no hidden paywalls.
          </p>
        </div>

        <PatientCareMockup />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="bg-white rounded-[28px] p-7 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-full bg-[#e1f4df] text-[#0f3e17] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider bg-[#f8f3eb] text-[#080331] px-3 py-1 rounded-full">
                    {f.badge}
                  </span>
                </div>
                <h2 className="font-serif text-2xl text-[#080331] font-normal">{f.title}</h2>
                <p className="text-xs sm:text-sm text-[#747679] leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Cross-Platform Mobile Access */}
        <div className="bg-[#1f2025] text-white rounded-[32px] p-8 md:p-12 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#31ce01]">
              <Smartphone className="w-4 h-4" /> Web Portal + Unified iOS &amp; Android App
            </div>
            <h2 className="font-serif text-3xl text-white font-normal">
              Continuous records across mobile and desktop browsers.
            </h2>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              Sign in with one account on mangahealthcare.com or our React Native mobile app with Firebase Cloud Messaging reminders and direct camera uploads.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <TrackedLink
                href="/auth?intent=instant"
                eventName="begin_onboarding"
                eventProps={{ surface: 'marketing', placement: 'features_bottom' }}
                className="bg-[#ff643b] text-white px-6 py-3 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
              >
                Launch Patient Portal <ArrowRight className="w-3.5 h-3.5" />
              </TrackedLink>
              <PortalLink
                portal="legal"
                path="/ndpr-privacy"
                className="border border-white/25 px-5 py-3 rounded-full text-xs font-medium text-neutral-200 hover:bg-white/10"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5" /> NDPA Privacy Standards
                </span>
              </PortalLink>
            </div>
          </div>
          <div className="bg-white text-[#080331] p-5 rounded-3xl text-center space-y-2 shrink-0 self-start md:self-auto">
            <QrCode className="w-20 h-20 mx-auto text-[#0a3922]" />
            <span className="text-[10px] font-mono font-bold block">mangahealthcare.com</span>
          </div>
        </div>
      </div>
    </MarketingPageShell>
  );
}
