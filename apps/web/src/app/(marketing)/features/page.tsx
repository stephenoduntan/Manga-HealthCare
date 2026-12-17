import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  Clock,
  CreditCard,
  FileText,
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
  title: 'Patient Platform Features — Bio-Data Vault, Video/Chat & PDF E-Prescriptions',
  description:
    'Explore Manga Healthcare patient capabilities: 8-point emergency triage, instant lobby vs. calendar booking, structured allergy vault, video/chat rooms, PDF e-prescriptions, and Paystack/USSD checkout.',
});

export default function PatientFeaturesPage() {
  const features = [
    {
      slug: 'emergency-triage',
      icon: ShieldAlert,
      badge: 'Safety Gate',
      cardTone: 'bg-[#ffede8] border-[#ff643b]/30 md:col-span-7',
      iconTone: 'bg-[#ff643b] text-white',
      title: 'Mandatory 8-Symptom Emergency Triage Gate',
      desc: 'Screens 8 acute red flags and clarifying free-text before payment, immediately halting unsafe remote bookings at ₦0 and presenting 112 / 767 ambulance dialers plus nearest State emergency lines.',
    },
    {
      slug: 'medical-biodata-vault',
      icon: HeartPulse,
      badge: 'Bio-Data Vault',
      cardTone: 'bg-white border-[#efeeeb] md:col-span-5',
      iconTone: 'bg-[#e1f4df] text-[#0f3e17]',
      title: 'Portable Medical Bio-Data Vault',
      desc: 'Store blood group, genotype (AA, AS, SS, AC), chronic conditions, current medications, surgical history, and categorized Drug/Food/Environmental allergies with severity levels.',
    },
    {
      slug: 'multi-modal-consultations',
      icon: Video,
      badge: 'Low-Data Resilient',
      cardTone: 'bg-[#ebf0f8] border-[#4865ff]/20 md:col-span-5',
      iconTone: 'bg-white text-[#4865ff]',
      title: 'Video, Audio & 3G Chat + Clinical Photo Uploads',
      desc: 'Consult in any mobile or desktop browser over encrypted WebRTC video, switch smoothly to audio or chat on slower connections, and attach clear rash photos or lab slips inside the room.',
    },
    {
      slug: 'digital-prescriptions',
      icon: FileText,
      badge: 'Verifiable PDF',
      cardTone: 'bg-[#e1f4df] border-[#b1dbb8] md:col-span-7',
      iconTone: 'bg-[#0a3922] text-white',
      title: 'Printable PDF E-Prescriptions & SOAP Summaries',
      desc: 'Access Chief Complaint, Body of Hx, Assessment, and Plan clinical summaries alongside a downloadable, MDCN-stamped PDF E-Prescription verifiable at partner pharmacies and labs via PAT-XXXX.',
    },
    {
      slug: 'instant-and-scheduled-care',
      icon: Clock,
      badge: 'Queue or Calendar',
      cardTone: 'bg-[#b1dbb8]/75 border-[#0f3e17]/15 md:col-span-6',
      iconTone: 'bg-white text-[#0a3922]',
      title: 'Instant Lobby & Scheduled Calendar Slots',
      desc: 'Enter the live "Talk to Doctor Now" GP waiting room or reserve protected calendar slots (mandatory for Psychiatrists, Counsellors & Clinical Psychologists) with 45m & 5m reminders.',
    },
    {
      slug: 'local-ngn-payments',
      icon: CreditCard,
      badge: 'Paystack & Flutterwave',
      cardTone: 'bg-white border-[#efeeeb] md:col-span-6',
      iconTone: 'bg-[#ebf0f8] text-[#4865ff]',
      title: 'Paystack, Bank Transfer & USSD + Follow-Up Savings',
      desc: 'Pay transparently in Naira via Card, Transfer, or USSD (*737#, *919#, *894#) with zero Beta subscriptions, automatic 50% 14-day follow-up discounts, and grace protections.',
    },
  ];

  return (
    <MarketingPageShell activeSurface="marketing">
      <div className="max-w-6xl mx-auto px-4 md:px-6 pt-10 pb-20 space-y-16">
        <div className="max-w-3xl space-y-4">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1.5 rounded-full border border-[#b1dbb8]">
            PATIENT PLATFORM FEATURES
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] text-[#080331] font-normal leading-[1.05] tracking-[-0.03em]">
            Clinical capabilities built for safety, clarity, and low-bandwidth access.
          </h1>
          <p className="text-base sm:text-lg text-[#222326]/80 leading-relaxed">
            Click any feature card below to read how it operates step by step and how it protects your care experience on mangahealthcare.com.
          </p>
        </div>

        <PatientCareMockup />

        {/* Asymmetric 12-Col Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <Link
                key={f.slug}
                href={`/features/${f.slug}`}
                className={`rounded-[24px] p-7 sm:p-8 border shadow-[0_8px_20px_rgba(75,68,57,0.06)] flex flex-col justify-between space-y-5 hover:border-[#0a3922]/40 transition group ${f.cardTone}`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${f.iconTone}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider bg-white text-[#080331] px-3 py-1 rounded-full border border-[#efeeeb]">
                      {f.badge}
                    </span>
                  </div>
                  <h2 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal leading-snug group-hover:text-[#0f3e17] transition">
                    {f.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#222326]/85 leading-relaxed">{f.desc}</p>
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4865ff]">
                  <span>Explore feature details</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </Link>
            );
          })}
        </div>

        {/* Browser + Mobile Continuity Card (Canopy Green) */}
        <div className="bg-[#0a3922] text-white rounded-[32px] p-8 md:p-12 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#b1dbb8]">
              <Smartphone className="w-4 h-4" /> Browser-Ready Web + Optional Mobile App
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl text-white font-normal">
              Continuous records across mobile and desktop browsers.
            </h2>
            <p className="text-xs sm:text-sm text-[#cfe7d3] leading-relaxed">
              Start immediately on mangahealthcare.com with zero downloads, or continue on our unified React Native mobile app with Firebase Cloud Messaging reminders and direct camera uploads.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <TrackedLink
                href="/auth?flow=signup&intent=instant"
                eventName="begin_onboarding"
                eventProps={{ surface: 'marketing', placement: 'features_bottom' }}
                className="bg-[#ff643b] text-white px-6 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 hover:brightness-110 transition"
              >
                Talk to a Doctor Now <ArrowRight className="w-3.5 h-3.5" />
              </TrackedLink>
              <PortalLink
                portal="legal"
                path="/ndpr-privacy"
                className="border border-white/25 px-5 py-3.5 rounded-full text-xs font-medium text-[#e1f4df] hover:bg-white/10"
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
