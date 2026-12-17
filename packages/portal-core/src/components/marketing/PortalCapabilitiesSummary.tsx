import React from 'react';
import {
  Activity,
  BarChart3,
  Calendar,
  ClipboardList,
  CreditCard,
  FileText,
  FlaskConical,
  HeartPulse,
  Lock,
  Radio,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Video,
  Wallet,
} from 'lucide-react';

export type CapabilityPortal = 'patient' | 'doctor' | 'partner' | 'admin';

interface CapabilityItem {
  icon: React.ComponentType<{ className?: string }>;
  badge: string;
  title: string;
  desc: string;
  surfaceClass: string;
  iconClass: string;
}

const PORTAL_SUMMARIES: Record<
  CapabilityPortal,
  {
    eyebrow: string;
    heading: string;
    subtitle: string;
    items: CapabilityItem[];
  }
> = {
  patient: {
    eyebrow: 'PATIENT PORTAL AT A GLANCE',
    heading: 'Everything built into mangahealthcare.com for patients',
    subtitle:
      'From pre-payment emergency triage and multi-modal clinical rooms to Nigerian local payments and pharmacy-ready prescriptions.',
    items: [
      {
        icon: Stethoscope,
        badge: 'Queue or Calendar',
        title: 'Instant Lobby vs. Scheduled Slots',
        desc: 'Enter the live "Talk to Doctor Now" queue for urgent GP visits, or book calendar slots (mandatory for Psychiatrists, Counsellors & Psychologists).',
        surfaceClass: 'bg-[#e1f4df] border-[#b1dbb8]',
        iconClass: 'bg-white text-[#0f3e17]',
      },
      {
        icon: ShieldAlert,
        badge: 'Safety First',
        title: '8-Symptom Emergency Triage Gate',
        desc: 'Mandatory red-flag screening before payment halts acute emergencies at ₦0 and surfaces 112 / 767 ambulance dialers.',
        surfaceClass: 'bg-[#ffede8] border-[#ff643b]/30',
        iconClass: 'bg-[#ff643b] text-white',
      },
      {
        icon: Video,
        badge: '3G Resilient',
        title: 'Video, Audio, Chat & Photo Uploads',
        desc: 'Consult over browser WebRTC video, switch cleanly to audio or chat on slow networks, and upload skin rash or lab photos.',
        surfaceClass: 'bg-white border-[#efeeeb]',
        iconClass: 'bg-[#ebf0f8] text-[#4865ff]',
      },
      {
        icon: CreditCard,
        badge: 'Paystack & Flutterwave',
        title: 'Card, Transfer & USSD + Follow-Up Savings',
        desc: 'Pay per consultation in Naira with Card, Bank Transfer, or USSD—plus discounted 14-day follow-up consultation fees.',
        surfaceClass: 'bg-[#ebf0f8] border-[#4865ff]/20',
        iconClass: 'bg-white text-[#4865ff]',
      },
      {
        icon: FileText,
        badge: 'Verified Care Record',
        title: 'Printable PDF E-Prescriptions',
        desc: 'Download MDCN-signed PDF e-prescriptions linked to your Patient ID (PAT-XXXX) for pharmacy, lab, and referral fulfillment.',
        surfaceClass: 'bg-[#b1dbb8]/55 border-[#0f3e17]/15',
        iconClass: 'bg-[#0a3922] text-white',
      },
    ],
  },
  doctor: {
    eyebrow: 'CLINICIAN PORTAL CAPABILITIES',
    heading: 'Inside doctor.mangahealthcare.com for physicians, therapists & locums',
    subtitle:
      'Built for structured Nigerian clinical documentation, pre-triaged consultations, and reliable biweekly payout tracking.',
    items: [
      {
        icon: ShieldCheck,
        badge: 'Credentialing',
        title: 'MDCN / CPCN / NACP Vetting & Locum ID',
        desc: 'Submit practicing licenses for Admin review; vetted surge clinicians receive an Admin-issued Locum ID (LOC-XXXX) for OTP login.',
        surfaceClass: 'bg-[#e1f4df] border-[#b1dbb8]',
        iconClass: 'bg-[#0a3922] text-white',
      },
      {
        icon: Calendar,
        badge: 'Availability',
        title: 'Weekly Slots & Live Lobby Claiming',
        desc: 'Configure daily hours, block dates, pause bookings anytime, or claim waiting triage-cleared patients from the live queue.',
        surfaceClass: 'bg-[#ebf0f8] border-[#4865ff]/20',
        iconClass: 'bg-white text-[#4865ff]',
      },
      {
        icon: HeartPulse,
        badge: 'Intake Context',
        title: 'Pre-Loaded Patient Bio-Data & Allergies',
        desc: 'Review blood group, genotype, drug/food allergies, chronic conditions, and uploaded photos as soon as the session opens.',
        surfaceClass: 'bg-white border-[#efeeeb]',
        iconClass: 'bg-[#ffede8] text-[#ff643b]',
      },
      {
        icon: ClipboardList,
        badge: 'Structured EHR',
        title: 'SOAP Charting & 1-Click PDF Prescriptions',
        desc: 'Document Chief Complaint, Body of Hx, Assessment, and Plan—then generate signed PDF e-prescriptions, lab orders, and referrals.',
        surfaceClass: 'bg-white border-[#efeeeb]',
        iconClass: 'bg-[#e1f4df] text-[#0f3e17]',
      },
      {
        icon: Wallet,
        badge: '14-Day Cycle',
        title: 'Transparent Biweekly Payout Ledger',
        desc: 'Track every completed, documented consultation automatically from ACCRUED status through biweekly NUBAN settlement.',
        surfaceClass: 'bg-[#b1dbb8]/55 border-[#0f3e17]/15',
        iconClass: 'bg-[#0a3922] text-white',
      },
    ],
  },
  partner: {
    eyebrow: 'PARTNER FULFILLMENT CAPABILITIES',
    heading: 'Inside partner.mangahealthcare.com for pharmacies, labs & referral clinics',
    subtitle:
      'Verify authentic digital orders directly in any desktop or counter browser with strict NDPR data minimization.',
    items: [
      {
        icon: SearchCheck,
        badge: 'Zero Bloat',
        title: 'Single-Field Patient ID (PAT-XXXX) Lookup',
        desc: 'Enter a patient’s PAT-XXXX identifier in any web browser—no proprietary POS hardware or EHR integration required.',
        surfaceClass: 'bg-[#e1f4df] border-[#b1dbb8]',
        iconClass: 'bg-[#0a3922] text-white',
      },
      {
        icon: FlaskConical,
        badge: 'Facility Scoped',
        title: 'Prescriptions, Lab Requests & Referrals',
        desc: 'Pharmacies view e-prescriptions, labs/radiology view diagnostic orders & upload PDFs, and referral hospitals view continuity summaries.',
        surfaceClass: 'bg-[#ebf0f8] border-[#4865ff]/20',
        iconClass: 'bg-white text-[#4865ff]',
      },
      {
        icon: ShieldCheck,
        badge: 'Prescriber Trust',
        title: 'Verifiable MDCN Doctor & Facility Audit',
        desc: 'Every order displays signing clinician credentials and verified drug/test specs while keeping confidential therapy notes private.',
        surfaceClass: 'bg-white border-[#efeeeb]',
        iconClass: 'bg-[#e1f4df] text-[#0f3e17]',
      },
      {
        icon: Lock,
        badge: 'NDPA / NDPR',
        title: 'Consent-Verified audit_log Accountability',
        desc: 'Every Patient ID lookup and dispensation update logs automatically to immutable compliance trails protecting both patient and facility.',
        surfaceClass: 'bg-[#b6ced5]/40 border-[#b6ced5]',
        iconClass: 'bg-[#080331] text-white',
      },
    ],
  },
  admin: {
    eyebrow: 'ADMIN & CLINICAL OPS BACK OFFICE',
    heading: 'What admin.mangahealthcare.com orchestrates in real time',
    subtitle:
      'Invite-only RBAC command center safeguarding clinical safety, practitioner vetting, live lobby capacity, and financial reconciliation.',
    items: [
      {
        icon: Radio,
        badge: 'Live Operations',
        title: 'Consultation Queue & Urgent Locum Dispatch',
        desc: 'Monitor active waiting room length, average lobby wait times, and surge thresholds to deploy vetted Locum doctors quickly.',
        surfaceClass: 'bg-[#e1f4df] border-[#b1dbb8]',
        iconClass: 'bg-[#0a3922] text-white',
      },
      {
        icon: ShieldCheck,
        badge: 'Vetting & Onboarding',
        title: 'MDCN, CPCN/NACP & Partner Facility Approval',
        desc: 'Verify clinician licenses, issue LOC-XXXX credentials, approve PCN/MLSCN/HEFAMAA partner docs, or communicate document feedback.',
        surfaceClass: 'bg-[#ebf0f8] border-[#4865ff]/20',
        iconClass: 'bg-white text-[#4865ff]',
      },
      {
        icon: Activity,
        badge: 'Safety Compliance',
        title: 'Emergency-Redirect & NDPR Audit Logs',
        desc: 'Inspect triggered emergency_redirect_log safety halts, ambulance routing compliance, and immutable Patient ID access trails.',
        surfaceClass: 'bg-[#ffede8] border-[#ff643b]/30',
        iconClass: 'bg-[#ff643b] text-white',
      },
      {
        icon: BarChart3,
        badge: 'Finance & Disputes',
        title: 'Disputes, Bookings & Revenue Analytics',
        desc: 'Resolve appointment no-shows and billing disputes, configure platform consultation fees & splits, and audit payout settlements.',
        surfaceClass: 'bg-white border-[#efeeeb]',
        iconClass: 'bg-[#080331] text-white',
      },
    ],
  },
};

export function PortalCapabilitiesSummary({
  portal,
  compact = false,
}: {
  portal: CapabilityPortal;
  compact?: boolean;
}) {
  const config = PORTAL_SUMMARIES[portal];

  if (compact) {
    return (
      <section
        aria-label={`${portal} portal capabilities summary`}
        className="bg-white rounded-3xl p-5 sm:p-6 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-4"
      >
        <div className="space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] block">
            {config.eyebrow}
          </span>
          <h2 className="font-serif text-xl sm:text-2xl text-[#080331] font-normal leading-snug">
            {config.heading}
          </h2>
          <p className="text-xs text-[#747679] leading-relaxed">{config.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {config.items.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className={`rounded-2xl p-4 border ${item.surfaceClass} space-y-1.5`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${item.iconClass}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#080331]/75 bg-white/80 px-2.5 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                </div>
                <h3 className="font-serif text-base text-[#080331] font-normal leading-snug">
                  {item.title}
                </h3>
                <p className="text-[11px] text-[#222326]/80 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label={`${portal} portal capabilities summary`}
      className="max-w-6xl mx-auto px-4 md:px-6 w-full space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-2xl space-y-2">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3.5 py-1 rounded-full border border-[#b1dbb8]">
            {config.eyebrow}
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal tracking-[-0.025em] leading-tight">
            {config.heading}
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-[#747679] max-w-md leading-relaxed">
          {config.subtitle}
        </p>
      </div>

      <div
        className={`grid grid-cols-1 md:grid-cols-2 ${
          config.items.length >= 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
        } gap-4`}
      >
        {config.items.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className={`rounded-[24px] p-5 border ${item.surfaceClass} shadow-[0_8px_20px_rgba(75,68,57,0.05)] flex flex-col justify-between space-y-3`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.iconClass}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#080331]/80 bg-white/85 px-2.5 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                </div>
                <h3 className="font-serif text-lg text-[#080331] font-normal leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs text-[#222326]/80 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
