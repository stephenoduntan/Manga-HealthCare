'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  Download,
  FileText,
  FlaskConical,
  HeartPulse,
  Lock,
  MessageSquare,
  PhoneCall,
  Pill,
  Radio,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Stethoscope,
  Upload,
  Video,
  Wallet,
} from 'lucide-react';

export type CapabilityPortal = 'patient' | 'doctor' | 'partner' | 'admin';

interface CapabilityItem {
  icon: React.ComponentType<{ className?: string }>;
  shortTitle: string;
  visualKey: string;
  badge: string;
  title: string;
  desc: string;
  highlights: string[];
  accentText: string;
  accentBar: string;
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
    eyebrow: 'WHAT WE DO • PATIENT PORTAL',
    heading: 'Everything built in for patients',
    subtitle:
      'From 60-second intake and multi-modal clinical rooms to verified pharmacy-ready prescriptions.',
    items: [
      {
        icon: Stethoscope,
        shortTitle: 'Lobby & Slots',
        visualKey: 'patient-lobby',
        badge: 'Queue or Calendar',
        title: 'Instant Lobby vs. Scheduled Slots',
        desc: 'Enter the live "Talk to Doctor Now" queue for urgent GP visits, or book calendar slots (mandatory for Psychiatrists, Counsellors & Psychologists).',
        highlights: [
          'Live queue wait estimates synced from Admin Ops',
          '45-min scheduled therapy & specialist sessions',
          'Reschedule or cancel directly from Appointments',
        ],
        accentText: 'text-[#0f3e17]',
        accentBar: 'bg-[#0a3922]',
        surfaceClass: 'bg-[#e1f4df] border-[#b1dbb8]',
        iconClass: 'bg-[#0a3922] text-white',
      },
      {
        icon: ShieldAlert,
        shortTitle: 'Emergency Triage',
        visualKey: 'patient-triage',
        badge: 'Safety First',
        title: '8-Symptom Emergency Triage Gate',
        desc: 'Mandatory red-flag screening before payment halts acute emergencies at ₦0 and surfaces 112 / 767 ambulance dialers.',
        highlights: [
          'Stops checkout before any fee is collected',
          'State-aware emergency & ambulance line routing',
          'Logged to emergency_redirect_log for safety review',
        ],
        accentText: 'text-[#ff643b]',
        accentBar: 'bg-[#ff643b]',
        surfaceClass: 'bg-[#ffede8] border-[#ff643b]/30',
        iconClass: 'bg-[#ff643b] text-white',
      },
      {
        icon: Video,
        shortTitle: 'Video, Audio & Chat',
        visualKey: 'patient-room',
        badge: '3G Resilient',
        title: 'Video, Audio, Chat & Photo Uploads',
        desc: 'Consult over browser WebRTC video, switch cleanly to audio or chat on slow networks, and upload skin rash or lab photos.',
        highlights: [
          'Easily accessible on web and mobile',
          'Seamless fallback between HD Video, Audio & Chat',
          '10m, 5m & 30s closing countdown reminders',
        ],
        accentText: 'text-[#4865ff]',
        accentBar: 'bg-[#4865ff]',
        surfaceClass: 'bg-[#ebf0f8] border-[#4865ff]/20',
        iconClass: 'bg-[#4865ff] text-white',
      },
      {
        icon: CreditCard,
        shortTitle: 'NGN Checkout',
        visualKey: 'patient-checkout',
        badge: 'Paystack & Flutterwave',
        title: 'Card, Transfer & USSD + Follow-Up Savings',
        desc: 'Pay per consultation in Naira with Card, Bank Transfer, or USSD—plus discounted 14-day follow-up consultation fees.',
        highlights: [
          'No mandatory subscription during Beta',
          'Default secure Paystack modal checkout',
          '50% 14-day follow-up fee prompt after visits',
        ],
        accentText: 'text-[#4865ff]',
        accentBar: 'bg-[#4865ff]',
        surfaceClass: 'bg-[#ebf0f8] border-[#4865ff]/20',
        iconClass: 'bg-[#4865ff] text-white',
      },
      {
        icon: FileText,
        shortTitle: 'PDF E-Prescriptions',
        visualKey: 'patient-rx',
        badge: 'Verified Care Record',
        title: 'Printable PDF E-Prescriptions',
        desc: 'Download MDCN-signed PDF e-prescriptions linked to your Patient ID (PAT-XXXX) for pharmacy, lab, and referral fulfillment.',
        highlights: [
          'Unique PAT-XXXX ID for zero-friction fulfillment',
          'Prescriber MDCN license displayed on every order',
          'Permanent Health Records timeline & SOAP summary',
        ],
        accentText: 'text-[#0a3922]',
        accentBar: 'bg-[#0a3922]',
        surfaceClass: 'bg-[#e1f4df] border-[#b1dbb8]',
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
        shortTitle: 'License & Locum ID',
        visualKey: 'doctor-vetting',
        badge: 'Credentialing',
        title: 'MDCN / CPCN / NACP Vetting & Locum ID',
        desc: 'Submit practicing licenses for Admin review; vetted surge clinicians receive an Admin-issued Locum ID (LOC-XXXX) for OTP login.',
        highlights: [
          'Supports GP, Psychiatrist, Counsellor & Psychologist',
          'Dedicated distraction-free onboarding setup',
          'Admin-issued LOC-XXXX credentials for surge cover',
        ],
        accentText: 'text-[#0f3e17]',
        accentBar: 'bg-[#0a3922]',
        surfaceClass: 'bg-[#e1f4df] border-[#b1dbb8]',
        iconClass: 'bg-[#0a3922] text-white',
      },
      {
        icon: Calendar,
        shortTitle: 'Schedule & Queue',
        visualKey: 'doctor-schedule',
        badge: 'Availability',
        title: 'Weekly Slots & Live Lobby Claiming',
        desc: 'Configure daily hours, block dates, pause bookings anytime, or claim waiting triage-cleared patients from the live queue.',
        highlights: [
          'Unified weekly schedule & slot duration controls',
          'Instant Pause Consultation toggle in header',
          'Real-time waiting lobby queue synced from Live Ops',
        ],
        accentText: 'text-[#4865ff]',
        accentBar: 'bg-[#4865ff]',
        surfaceClass: 'bg-[#ebf0f8] border-[#4865ff]/20',
        iconClass: 'bg-[#4865ff] text-white',
      },
      {
        icon: HeartPulse,
        shortTitle: 'Bio-Data & Allergies',
        visualKey: 'doctor-biodata',
        badge: 'Intake Context',
        title: 'Pre-Loaded Patient Bio-Data & Allergies',
        desc: 'Review blood group, genotype, drug/food allergies, chronic conditions, and uploaded photos as soon as the session opens.',
        highlights: [
          'Severe drug allergy alerts pinned at the top',
          'Chronic condition & current medication history',
          'Inline clinical photo & lab slip attachments',
        ],
        accentText: 'text-[#ff643b]',
        accentBar: 'bg-[#ff643b]',
        surfaceClass: 'bg-[#ffede8] border-[#ff643b]/30',
        iconClass: 'bg-[#ff643b] text-white',
      },
      {
        icon: ClipboardList,
        shortTitle: 'SOAP & 1-Click Rx',
        visualKey: 'doctor-soap',
        badge: 'Structured EHR',
        title: 'SOAP Charting & 1-Click PDF Prescriptions',
        desc: 'Document Chief Complaint, Body of Hx, Assessment, and Plan—then generate signed PDF e-prescriptions, lab orders, and referrals.',
        highlights: [
          'Standardized Chief Complaint, Hx, Assessment & Plan',
          'One-click PDF e-Rx, lab & specialist referrals',
          'Automatic session timestamps & archive reference',
        ],
        accentText: 'text-[#0a3922]',
        accentBar: 'bg-[#0a3922]',
        surfaceClass: 'bg-[#e1f4df] border-[#b1dbb8]',
        iconClass: 'bg-[#0a3922] text-white',
      },
      {
        icon: Wallet,
        shortTitle: 'Biweekly Payouts',
        visualKey: 'doctor-payouts',
        badge: '14-Day Cycle',
        title: 'Transparent Biweekly Payout Ledger',
        desc: 'Track every completed, documented consultation automatically from ACCRUED status through biweekly NUBAN settlement.',
        highlights: [
          'Automatic NUBAN bank account name resolution',
          'Clear accrued vs. settled payout status ledger',
          'Platform-configured fee split & bonus visibility',
        ],
        accentText: 'text-[#0a3922]',
        accentBar: 'bg-[#0a3922]',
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
        shortTitle: 'PAT-XXXX Lookup',
        visualKey: 'partner-lookup',
        badge: 'Zero Bloat',
        title: 'Single-Field Patient ID (PAT-XXXX) Lookup',
        desc: 'Enter a patient’s PAT-XXXX identifier in any web browser—no proprietary POS hardware or EHR integration required.',
        highlights: [
          'Works on any counter tablet, laptop, or desktop',
          'Verification results open in a clean modal drawer',
          'Unverified facilities blocked until Admin approval',
        ],
        accentText: 'text-[#0f3e17]',
        accentBar: 'bg-[#0a3922]',
        surfaceClass: 'bg-[#e1f4df] border-[#b1dbb8]',
        iconClass: 'bg-[#0a3922] text-white',
      },
      {
        icon: FlaskConical,
        shortTitle: 'Scoped Fulfillment',
        visualKey: 'partner-scoped',
        badge: 'Facility Scoped',
        title: 'Prescriptions, Lab Requests & Referrals',
        desc: 'Pharmacies view e-prescriptions, labs/radiology view diagnostic orders & upload PDFs, and referral hospitals view continuity summaries.',
        highlights: [
          'Pharmacies dispense & confirm Rx completion',
          'Diagnostic labs & radiology upload signed PDF results',
          'Referral hospitals access full continuity summaries',
        ],
        accentText: 'text-[#4865ff]',
        accentBar: 'bg-[#4865ff]',
        surfaceClass: 'bg-[#ebf0f8] border-[#4865ff]/20',
        iconClass: 'bg-[#4865ff] text-white',
      },
      {
        icon: ShieldCheck,
        shortTitle: 'MDCN Verification',
        visualKey: 'partner-mdcn',
        badge: 'Prescriber Trust',
        title: 'Verifiable MDCN Doctor & Facility Audit',
        desc: 'Every order displays signing clinician credentials and verified drug/test specs while keeping confidential therapy notes private.',
        highlights: [
          'Eliminates illegible handwriting errors',
          'Shows active MDCN / board credential badge',
          'Therapy & psychotherapy notes remain hidden',
        ],
        accentText: 'text-[#0a3922]',
        accentBar: 'bg-[#0a3922]',
        surfaceClass: 'bg-[#e1f4df] border-[#b1dbb8]',
        iconClass: 'bg-[#0a3922] text-white',
      },
      {
        icon: Lock,
        shortTitle: 'NDPR Audit Trail',
        visualKey: 'partner-audit',
        badge: 'NDPA / NDPR',
        title: 'Consent-Verified audit_log Accountability',
        desc: 'Every Patient ID lookup and dispensation update logs automatically to immutable compliance trails protecting both patient and facility.',
        highlights: [
          'Full timestamped record of every lookup event',
          'Facility type locked once Admin-verified',
          'Built for PCN / MLSCN / HEFAMAA governance',
        ],
        accentText: 'text-[#080331]',
        accentBar: 'bg-[#080331]',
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
        shortTitle: 'Live Queue & Surge',
        visualKey: 'admin-queue',
        badge: 'Live Operations',
        title: 'Consultation Queue & Urgent Locum Dispatch',
        desc: 'Monitor active waiting room length, average lobby wait times, and surge thresholds to deploy vetted Locum doctors quickly.',
        highlights: [
          'Real-time waiting room queue & wait duration',
          'Urgent Locum surge dispatch alerts',
          'Live platform activity stream',
        ],
        accentText: 'text-[#0f3e17]',
        accentBar: 'bg-[#0a3922]',
        surfaceClass: 'bg-[#e1f4df] border-[#b1dbb8]',
        iconClass: 'bg-[#0a3922] text-white',
      },
      {
        icon: ShieldCheck,
        shortTitle: 'Credential Vetting',
        visualKey: 'admin-vetting',
        badge: 'Vetting & Onboarding',
        title: 'MDCN, CPCN/NACP & Partner Facility Approval',
        desc: 'Verify clinician licenses, issue LOC-XXXX credentials, approve PCN/MLSCN/HEFAMAA partner docs, or communicate document feedback.',
        highlights: [
          'Credential inspection & direct email feedback',
          'Direct user onboarding with auto Public IDs',
          'Granular Admin Team RBAC management',
        ],
        accentText: 'text-[#4865ff]',
        accentBar: 'bg-[#4865ff]',
        surfaceClass: 'bg-[#ebf0f8] border-[#4865ff]/20',
        iconClass: 'bg-[#4865ff] text-white',
      },
      {
        icon: Activity,
        shortTitle: 'Safety & NDPR Logs',
        visualKey: 'admin-logs',
        badge: 'Safety Compliance',
        title: 'Emergency-Redirect & NDPR Audit Logs',
        desc: 'Inspect triggered emergency_redirect_log safety halts, ambulance routing compliance, and immutable Patient ID access trails.',
        highlights: [
          'State emergency & ambulance line directory',
          'Full emergency triage redirect audit trail',
          'Immutable NDPR record access logging',
        ],
        accentText: 'text-[#ff643b]',
        accentBar: 'bg-[#ff643b]',
        surfaceClass: 'bg-[#ffede8] border-[#ff643b]/30',
        iconClass: 'bg-[#ff643b] text-white',
      },
      {
        icon: BarChart3,
        shortTitle: 'Finance & Disputes',
        visualKey: 'admin-finance',
        badge: 'Finance & Disputes',
        title: 'Disputes, Bookings & Revenue Analytics',
        desc: 'Resolve appointment no-shows and billing disputes, configure platform consultation fees & splits, and audit payout settlements.',
        highlights: [
          'Centralized consultation fee & split configuration',
          'No-show refund & penalty enforcement ledger',
          'Support tickets & broadcast announcements',
        ],
        accentText: 'text-[#080331]',
        accentBar: 'bg-[#080331]',
        surfaceClass: 'bg-[#ebf0f8] border-[#efeeeb]',
        iconClass: 'bg-[#080331] text-white',
      },
    ],
  },
};

function CapabilityAppIllustration({ visualKey }: { visualKey: string }) {
  switch (visualKey) {
    case 'patient-lobby':
      return (
        <div className="bg-[#f8f3eb] rounded-xl p-4 sm:p-6 border border-[#e7e1d5] space-y-5 text-xs">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#e7e1d5]">
            <span className="inline-flex items-center gap-2 font-semibold text-[#080331]">
              <span className="w-2 h-2 rounded-full bg-[#31ce01] animate-pulse" />
              Care Routing Mode
            </span>
            <span className="font-mono text-[10px] bg-white px-2.5 py-0.5 rounded-full text-[#0f3e17] border border-[#b1dbb8]">
              Live Ops Synced
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-white rounded-2xl p-4 border border-[#b1dbb8] shadow-[0_8px_18px_rgba(10,57,34,0.06)] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17] bg-[#e1f4df] px-2.5 py-0.5 rounded-full">
                  Instant GP Lobby
                </span>
                <span className="font-mono text-[10px] font-bold text-[#0f3e17]">~4 min</span>
              </div>
              <strong className="font-serif text-lg text-[#080331] font-normal block leading-snug">
                Talk to Doctor Now
              </strong>
              <p className="text-[11px] text-[#5a5c63] leading-snug">
                Uncomplicated fever, malaria symptoms, UTIs &amp; rashes.
              </p>
              <div className="flex items-center justify-between pt-1">
                <span className="inline-flex -space-x-1.5">
                  <span className="w-6 h-6 rounded-full bg-[#0a3922] text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
                    Dr
                  </span>
                  <span className="w-6 h-6 rounded-full bg-[#4865ff] text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
                    MD
                  </span>
                  <span className="w-6 h-6 rounded-full bg-[#ff643b] text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
                    GP
                  </span>
                </span>
                <span className="text-[10px] font-semibold text-[#0f3e17]">3 GPs online</span>
              </div>
            </div>

            <div className="bg-[#ebf0f8] rounded-2xl p-4 border border-[#4865ff]/25 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#4865ff] bg-white px-2.5 py-0.5 rounded-full">
                  Scheduled Slot
                </span>
                <span className="font-mono text-[10px] font-bold text-[#4865ff]">45 min</span>
              </div>
              <strong className="font-serif text-lg text-[#080331] font-normal block leading-snug">
                Dr. Amaka O. • Psychiatrist
              </strong>
              <div className="grid grid-cols-2 gap-1.5 text-[10px] font-semibold">
                <span className="bg-white text-[#080331] py-1.5 px-2 rounded-lg text-center border border-[#d9e2f2]">
                  Tue 10:00
                </span>
                <span className="bg-[#4865ff] text-white py-1.5 px-2 rounded-lg text-center">
                  Wed 14:30
                </span>
              </div>
              <div className="flex items-center gap-1 text-[10px] text-[#4865ff] font-medium">
                <Clock className="w-3 h-3" /> 45m &amp; 5m reminders
              </div>
            </div>
          </div>
        </div>
      );

    case 'patient-triage':
      return (
        <div className="bg-[#ffede8] rounded-xl p-4 sm:p-6 border border-[#ff643b]/30 space-y-5 text-xs">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#ff643b]/20">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#ff643b]">
              <ShieldAlert className="w-4 h-4" />
              Pre-Payment 8-Symptom Safety Gate
            </span>
            <span className="font-mono text-[10px] bg-white px-2.5 py-0.5 rounded-full text-[#080331] border border-[#ff643b]/30">
              ₦0 if halted
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[
              { label: 'Chest pain or radiating pressure', flagged: true },
              { label: 'Severe difficulty breathing', flagged: false },
              { label: 'Sudden weakness or slurred speech', flagged: false },
              { label: 'Uncontrolled bleeding or seizure', flagged: false },
            ].map((item) => (
              <div
                key={item.label}
                className={`px-3 py-2.5 rounded-xl border flex items-center gap-2 ${
                  item.flagged
                    ? 'bg-white border-[#ff643b] text-[#080331] font-semibold shadow-xs'
                    : 'bg-white/75 border-[#efeeeb] text-[#5a5c63]'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-sm flex items-center justify-center text-[10px] shrink-0 ${
                    item.flagged ? 'bg-[#ff643b] text-white font-bold' : 'border border-neutral-300 bg-white'
                  }`}
                >
                  {item.flagged ? '!' : ''}
                </span>
                <span className="truncate">{item.label}</span>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl p-3.5 border border-[#ff643b]/40 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#ff643b] text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <strong className="text-[#080331] block text-[11px]">
                  Checkout Halted • Emergency Redirect
                </strong>
                <span className="text-[10px] text-[#5a5c63]">
                  Logged to <code className="font-mono">emergency_redirect_log</code>
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="bg-[#ff643b] text-white px-3 py-1.5 rounded-full text-[10px] font-semibold inline-flex items-center gap-1">
                <PhoneCall className="w-3 h-3" /> 112
              </span>
              <span className="bg-[#f8f3eb] text-[#080331] border border-[#ff643b]/30 px-3 py-1.5 rounded-full text-[10px] font-semibold">
                767
              </span>
            </div>
          </div>
        </div>
      );

    case 'patient-room':
      return (
        <div className="bg-[#080331] rounded-xl p-4 sm:p-6 text-white space-y-4 text-xs shadow-[0_14px_30px_rgba(8,3,49,0.2)]">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
            <div>
              <strong className="text-sm text-white block">Dr. Amina Chika Adesina</strong>
              <span className="text-[10px] text-[#b4c0c6] font-mono">
                General Practitioner • MDCN-64129
              </span>
            </div>
            <span className="font-mono text-[10px] bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-full font-semibold">
              09:45 left
            </span>
          </div>

          <div className="flex items-center gap-1.5 bg-white/10 p-1 rounded-full">
            <span className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-full bg-white text-[#080331] text-[10px] font-semibold">
              <Video className="w-3 h-3 text-[#4865ff]" /> HD Video
            </span>
            <span className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-full text-white/75 text-[10px] font-semibold">
              <PhoneCall className="w-3 h-3" /> Audio
            </span>
            <span className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-full text-white/75 text-[10px] font-semibold">
              <MessageSquare className="w-3 h-3" /> 3G Chat
            </span>
          </div>

          <div className="space-y-2">
            <div className="bg-white/10 rounded-xl rounded-tl-sm px-3.5 py-2.5 max-w-[90%] text-[11px] text-[#e8ecf4]">
              I reviewed your allergy alert. Please upload a clear photo of the forearm rash.
            </div>
            <div className="flex justify-end">
              <div className="bg-[#ebf0f8] text-[#080331] rounded-xl rounded-tr-sm px-3.5 py-2 max-w-[85%] space-y-1">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold text-[#4865ff]">
                  <Upload className="w-3 h-3" /> skin-rash-photo.jpg
                </span>
                <p className="text-[11px] text-[#222326]">Uploaded safely over 3G.</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] text-[#b4c0c6] pt-1">
            <span className="inline-flex items-center gap-1.5 text-[#31ce01]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#31ce01]" /> Encrypted WebSocket Live
            </span>
            <span>Alerts at 10m • 5m • 30s</span>
          </div>
        </div>
      );

    case 'patient-checkout':
      return (
        <div className="bg-[#ebf0f8] rounded-xl p-4 sm:p-6 border border-[#4865ff]/25 space-y-4 text-xs">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#4865ff]/15">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#4865ff] block">
                Paystack &amp; Flutterwave Checkout
              </span>
              <strong className="font-serif text-lg text-[#080331] font-normal">
                Transparent NGN Fees
              </strong>
            </div>
            <span className="bg-[#e1f4df] text-[#0f3e17] px-2.5 py-1 rounded-full text-[10px] font-bold border border-[#b1dbb8]">
              50% Follow-Up Off
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-white rounded-xl p-3.5 border border-[#efeeeb]">
              <span className="text-[10px] text-[#747679] block">Standard GP</span>
              <strong className="font-serif text-2xl text-[#080331] font-normal">₦10,000</strong>
              <span className="text-[10px] text-[#0f3e17] block mt-0.5">No subscription</span>
            </div>
            <div className="bg-white rounded-xl p-3.5 border-2 border-[#4865ff] shadow-xs">
              <span className="text-[10px] font-semibold text-[#4865ff] block">14-Day Follow-Up</span>
              <strong className="font-serif text-2xl text-[#0a3922] font-normal">₦5,000</strong>
              <span className="text-[10px] text-[#0f3e17] font-semibold block mt-0.5">Save 50%</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-[10px] font-semibold text-[#080331]">
            <div className="bg-white rounded-xl py-2.5 px-2 border border-[#4865ff] flex items-center justify-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-[#4865ff]" /> Card
            </div>
            <div className="bg-white rounded-xl py-2.5 px-2 border border-[#efeeeb] flex items-center justify-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#0f3e17]" /> Transfer
            </div>
            <div className="bg-white rounded-xl py-2.5 px-2 border border-[#efeeeb] flex items-center justify-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-[#ff643b]" /> *737# USSD
            </div>
          </div>
        </div>
      );

    case 'patient-rx':
      return (
        <div className="bg-[#e1f4df] rounded-xl p-4 sm:p-6 border border-[#b1dbb8] space-y-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#0f3e17]/15">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17] block">
                Signed PDF E-Prescription
              </span>
              <strong className="font-serif text-lg text-[#080331] font-normal">
                Dr. Chidi Sani • MDCN-78320
              </strong>
            </div>
            <span className="inline-flex items-center gap-1 bg-[#0a3922] text-white px-2.5 py-1 rounded-full text-[10px] font-semibold">
              <Download className="w-3 h-3" /> PDF Ready
            </span>
          </div>

          <div className="space-y-2">
            <div className="bg-white rounded-xl p-3 border border-[#b1dbb8] flex items-center justify-between">
              <div>
                <strong className="text-[#080331] block">1. Loratadine 10mg Tablet</strong>
                <span className="text-[10px] text-[#747679]">1 tab Once Daily (OD) • 7 Days</span>
              </div>
              <Pill className="w-4 h-4 text-[#0f3e17]" />
            </div>
            <div className="bg-white rounded-xl p-3 border border-[#b1dbb8] flex items-center justify-between">
              <div>
                <strong className="text-[#080331] block">2. Hydrocortisone 1% Cream</strong>
                <span className="text-[10px] text-[#747679]">Apply thinly Twice Daily (BD) • 5 Days</span>
              </div>
              <Pill className="w-4 h-4 text-[#0f3e17]" />
            </div>
          </div>

          <div className="bg-white/90 rounded-xl px-3.5 py-2.5 border border-[#b1dbb8] flex items-center justify-between text-[10px]">
            <span className="font-mono font-bold text-[#080331]">PAT-48291</span>
            <span className="inline-flex items-center gap-1 text-[#0f3e17] font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#31ce01]" /> Pharmacy Verified
            </span>
          </div>
        </div>
      );

    case 'doctor-vetting':
      return (
        <div className="bg-[#e1f4df] rounded-xl p-5 border border-[#b1dbb8] space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17]">
              Credential Verification
            </span>
            <span className="font-mono text-[10px] bg-[#0a3922] text-white px-2.5 py-0.5 rounded-full">
              VERIFIED
            </span>
          </div>
          <div className="bg-white rounded-xl p-4 border border-[#b1dbb8] space-y-2">
            <strong className="font-serif text-lg text-[#080331] font-normal block">
              Dr. Ikenna Madu
            </strong>
            <div className="flex flex-wrap gap-2 font-mono text-[10px]">
              <span className="bg-[#f8f3eb] px-2.5 py-1 rounded-full">MDCN-84102</span>
              <span className="bg-[#ebf0f8] text-[#4865ff] px-2.5 py-1 rounded-full font-bold">
                LOC-4920
              </span>
            </div>
          </div>
          <p className="text-[11px] text-[#0f3e17]">
            Approved clinicians unlock live queue claims &amp; scheduled calendars immediately.
          </p>
        </div>
      );

    case 'doctor-schedule':
      return (
        <div className="bg-[#ebf0f8] rounded-xl p-5 border border-[#4865ff]/25 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <strong className="font-serif text-lg text-[#080331] font-normal">
              Weekly Shift Controls
            </strong>
            <span className="bg-white text-[#0f3e17] px-2.5 py-1 rounded-full text-[10px] font-semibold border border-[#b1dbb8]">
              Accepting Bookings
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-[10px]">
            {['Mon 09–17', 'Wed 10–16', 'Fri 09–14'].map((slot) => (
              <div key={slot} className="bg-white rounded-xl p-2.5 text-center border border-[#d9e2f2] font-semibold text-[#080331]">
                {slot}
              </div>
            ))}
          </div>
          <div className="bg-white rounded-xl p-3 border border-[#efeeeb] flex items-center justify-between">
            <span className="text-[#080331] font-semibold">Instant Lobby Queue</span>
            <span className="font-mono text-[10px] text-[#4865ff] font-bold">2 waiting (cleared)</span>
          </div>
        </div>
      );

    case 'doctor-biodata':
      return (
        <div className="bg-[#ffede8] rounded-xl p-5 border border-[#ff643b]/30 space-y-3 text-xs">
          <div className="bg-white rounded-xl p-3.5 border border-[#ff643b] flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#ff643b] shrink-0" />
            <div>
              <strong className="text-[#080331] block">Severe Drug Allergy: Penicillin</strong>
              <span className="text-[10px] text-[#5a5c63]">Pinned automatically before prescribing</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-white rounded-xl p-3 border border-[#efeeeb]">
              <span className="text-[10px] text-[#747679] block">Blood Group</span>
              <strong className="text-[#080331]">O Positive (O+)</strong>
            </div>
            <div className="bg-white rounded-xl p-3 border border-[#efeeeb]">
              <span className="text-[10px] text-[#747679] block">Genotype</span>
              <strong className="text-[#080331]">AA</strong>
            </div>
          </div>
        </div>
      );

    case 'doctor-soap':
      return (
        <div className="bg-[#f8f3eb] rounded-xl p-5 border border-[#e7e1d5] space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#0f3e17] text-[11px]">Structured SOAP Note</span>
            <span className="font-mono text-[10px] bg-white px-2 py-0.5 rounded-full">PAT-48291</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-white rounded-xl p-2.5 border border-[#efeeeb]">
              <strong className="block text-[10px] text-[#080331]">Chief Complaint</strong>
              <span className="text-[10px] text-[#5a5c63]">Forearm rash × 3 days</span>
            </div>
            <div className="bg-white rounded-xl p-2.5 border border-[#efeeeb]">
              <strong className="block text-[10px] text-[#080331]">Assessment</strong>
              <span className="text-[10px] text-[#5a5c63]">Contact dermatitis</span>
            </div>
          </div>
          <div className="bg-[#0a3922] text-white rounded-xl px-3.5 py-2.5 flex items-center justify-between text-[11px] font-semibold">
            <span>Sign PDF E-Prescription</span>
            <FileText className="w-3.5 h-3.5 text-[#31ce01]" />
          </div>
        </div>
      );

    case 'doctor-payouts':
      return (
        <div className="bg-[#ebf0f8] rounded-xl p-5 border border-[#4865ff]/25 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#4865ff]">
              Biweekly Payout Ledger
            </span>
            <span className="bg-[#e1f4df] text-[#0f3e17] px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold">
              ACCRUED
            </span>
          </div>
          <div className="font-serif text-3xl text-[#080331] font-normal">₦210,000</div>
          <div className="bg-white rounded-xl p-3 border border-white flex items-center justify-between text-[11px]">
            <span className="text-[#5a5c63]">Prior Cycle • GTBank NUBAN</span>
            <span className="bg-[#0a3922] text-white px-2.5 py-0.5 rounded-full font-mono text-[10px]">
              PAID_BIWEEKLY
            </span>
          </div>
        </div>
      );

    case 'partner-lookup':
      return (
        <div className="bg-[#f8f3eb] rounded-xl p-5 border border-[#e7e1d5] space-y-3 text-xs">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17] block">
            Browser Counter Lookup
          </span>
          <div className="bg-white rounded-xl border border-[#0a3922]/30 px-4 py-3 flex items-center justify-between font-mono font-bold text-[#080331]">
            <span className="inline-flex items-center gap-2">
              <SearchCheck className="w-4 h-4 text-[#0f3e17]" /> PAT-48291
            </span>
            <span className="bg-[#0a3922] text-white px-3 py-1 rounded-full font-sans text-[10px] font-semibold">
              Verify
            </span>
          </div>
          <p className="text-[11px] text-[#5a5c63]">
            No POS hardware or EHR integration required—runs cleanly in any browser.
          </p>
        </div>
      );

    case 'partner-scoped':
      return (
        <div className="bg-[#ebf0f8] rounded-xl p-5 border border-[#4865ff]/25 space-y-2.5 text-xs">
          {[
            { role: 'Pharmacy', scope: 'Active E-Prescriptions only', badge: 'Dispense' },
            { role: 'Diagnostic Lab', scope: 'Lab test requisitions + PDF upload', badge: 'Upload' },
            { role: 'Referral Hospital', scope: 'Clinical continuity (therapy shielded)', badge: 'Handoff' },
          ].map((row) => (
            <div key={row.role} className="bg-white rounded-xl p-3 border border-[#efeeeb] flex items-center justify-between gap-2">
              <div>
                <strong className="text-[#080331] block">{row.role}</strong>
                <span className="text-[10px] text-[#5a5c63]">{row.scope}</span>
              </div>
              <span className="bg-[#e1f4df] text-[#0f3e17] px-2.5 py-1 rounded-full text-[10px] font-semibold shrink-0">
                {row.badge}
              </span>
            </div>
          ))}
        </div>
      );

    case 'partner-mdcn':
      return (
        <div className="bg-[#e1f4df] rounded-xl p-5 border border-[#b1dbb8] space-y-3 text-xs">
          <div className="bg-white rounded-xl p-4 border border-[#b1dbb8] flex items-center justify-between">
            <div>
              <strong className="text-[#080331] block">Dr. Chidi Sani</strong>
              <span className="font-mono text-[10px] text-[#0f3e17]">MDCN-78320 • Verified</span>
            </div>
            <ShieldCheck className="w-6 h-6 text-[#0f3e17]" />
          </div>
          <div className="bg-white/80 rounded-xl p-3 border border-[#b1dbb8] flex items-center gap-2 text-[11px] text-[#0f3e17]">
            <Lock className="w-4 h-4 shrink-0" />
            <span>Private mental health notes stay hidden under NDPR rules.</span>
          </div>
        </div>
      );

    case 'partner-audit':
      return (
        <div className="bg-[#f8f3eb] rounded-xl p-5 border border-[#d8d5ce] space-y-2.5 text-xs">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#080331] block">
            Immutable NDPR audit_log
          </span>
          {[
            { action: 'LOOKUP_VERIFIED', target: 'PAT-48291', time: '14:22 WAT' },
            { action: 'RX_DISPENSED', target: 'RX-99041', time: '14:25 WAT' },
          ].map((entry) => (
            <div key={entry.target} className="bg-white rounded-xl p-3 border border-[#efeeeb] flex items-center justify-between font-mono text-[10px]">
              <span className="text-[#0f3e17] font-bold">{entry.action}</span>
              <span className="text-[#080331]">{entry.target}</span>
              <span className="text-[#747679]">{entry.time}</span>
            </div>
          ))}
        </div>
      );

    default:
      return (
        <div className="bg-[#f8f3eb] rounded-xl p-5 border border-[#e7e1d5] space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <strong className="font-serif text-lg text-[#080331] font-normal">
              Live Operations Telemetry
            </strong>
            <span className="bg-[#e1f4df] text-[#0f3e17] px-2.5 py-0.5 rounded-full text-[10px] font-semibold">
              Active
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-white rounded-xl p-3 border border-[#efeeeb]">
              <span className="text-[10px] text-[#747679] block">Audit Status</span>
              <strong className="text-[#0f3e17]">NDPR Logged</strong>
            </div>
            <div className="bg-white rounded-xl p-3 border border-[#efeeeb]">
              <span className="text-[10px] text-[#747679] block">Triage Guard</span>
              <strong className="text-[#ff643b]">112 / 767 Live</strong>
            </div>
          </div>
        </div>
      );
  }
}

const AUTO_CYCLE_MS = 6000;

export function PortalCapabilitiesSummary({
  portal,
  compact = false,
}: {
  portal: CapabilityPortal;
  compact?: boolean;
}) {
  const config = PORTAL_SUMMARIES[portal];
  const [activeIndex, setActiveIndex] = useState(0);
  const [inView, setInView] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [progressKey, setProgressKey] = useState(0);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(media.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    media.addEventListener?.('change', onChange);
    return () => media.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (compact) return;
    const el = sectionRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [compact]);

  useEffect(() => {
    if (compact || !inView || reducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % config.items.length);
      setProgressKey((prev) => prev + 1);
    }, AUTO_CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [compact, inView, reducedMotion, config.items.length, progressKey]);

  const handleSelect = (idx: number) => {
    setActiveIndex(idx);
    setProgressKey((prev) => prev + 1);
  };

  if (compact) {
    return (
      <section
        aria-label={`${portal} portal capabilities summary`}
        className="bg-white rounded-3xl p-5 sm:p-6 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-4"
      >
        <div className="space-y-1">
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

  const activeItem = config.items[activeIndex] ?? config.items[0];
  if (!activeItem) return null;
  const ActiveIcon = activeItem.icon;
  const lgGridColsClass = config.items.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-5';

  return (
    <section
      ref={sectionRef}
      aria-label={`${portal} portal capabilities summary`}
      className="max-w-7xl mx-auto px-4 md:px-8 xl:px-0 w-full py-24"
    >
      <style>{`
        @keyframes manga-cap-progress {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
      `}</style>

      {/* Header */}
      <div
        className={`flex flex-col md:flex-row md:items-end justify-between pb-4 md:pb-6 lg:pb-12 gap-4 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          inView || reducedMotion ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`}
      >
        <div className="space-y-2 max-w-xl">
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] text-[#080331] font-normal tracking-[-0.03em] leading-[1.08]">
            {config.heading}
          </h2>
        </div>
        <p className="text-sm sm:text-[15px] text-[#5a5c63] leading-relaxed max-w-md">
          {config.subtitle}
        </p>
      </div>

      {/* Top Tab / Mini-Nav with Left-to-Right Progress Bar */}
      <div
        role="tablist"
        aria-label={`${portal} capabilities tabs`}
        className={`flex overflow-x-auto pb-1 lg:pb-0 lg:grid border-b border-[#222326]/25 rounded-t-2xl ${lgGridColsClass}`}
      >
        {config.items.map((item, idx) => {
          const Icon = item.icon;
          const isActive = idx === activeIndex;

          return (
            <button
              key={item.title}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`capability-panel-${portal}-${idx}`}
              id={`capability-tab-${portal}-${idx}`}
              onClick={() => handleSelect(idx)}
              className={`relative overflow-hidden shrink-0 min-w-[180px] lg:min-w-0 flex items-center gap-3 px-4 py-3.5 text-left transition-all duration-300 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4865ff]/40 ${
                isActive
                  ? 'bg-white border-[#080331]/20 shadow-[0_10px_24px_rgba(75,68,57,0.08)]'
                  : 'bg-white/55 border-[#e6e3dc] hover:bg-white/85'
              }`}
            >
              <span
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-300 ${
                  isActive
                    ? item.iconClass
                    : 'bg-[#f8f3eb] text-[#5a5c63]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <span
                className={`text-xs sm:text-[13px] font-semibold leading-tight transition-colors duration-300 ${
                  isActive ? 'text-[#080331]' : 'text-[#5a5c63]'
                }`}
              >
                {item.shortTitle}
              </span>

              {/* Active Left-to-Right Progress Track */}
              <span
                aria-hidden="true"
                className={`absolute left-0 right-0 top-0 h-[3px] bg-[#080331]/8 transition-opacity duration-200 ${
                  isActive ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <span
                  key={isActive ? `progress-${progressKey}` : `idle-${idx}`}
                  className={`block h-full w-full origin-left ${item.accentBar}`}
                  style={
                    isActive && inView && !reducedMotion
                      ? {
                          animation: `manga-cap-progress ${AUTO_CYCLE_MS}ms linear forwards`,
                        }
                      : {
                          transform: isActive ? 'scaleX(1)' : 'scaleX(0)',
                        }
                  }
                />
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Panel: Left Content + Right App UI Illustration */}
      <div
        role="tabpanel"
        id={`capability-panel-${portal}-${activeIndex}`}
        aria-labelledby={`capability-tab-${portal}-${activeIndex}`}
        key={`${portal}-panel-${activeIndex}`}
        className="bg-white p-6 sm:p-8 lg:p-10 shadow-[0_14px_34px_rgba(75,68,57,0.06)] rounded-b-2xl content-center min-h-[360px] lg:min-h-[440px] transition-all duration-300"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20 items-center">
          {/* Left: Title, Description & Highlights */}
          <div className="lg:col-span-6 space-y-5">
            {/* <span
              className={`inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] px-3.5 py-1.5 rounded-full border ${activeItem.surfaceClass} ${activeItem.accentText}`}
            >
              <ActiveIcon className="w-3.5 h-3.5" />
              <span>{activeItem.badge}</span>
            </span> */}

            <div className="space-y-8">
              <h3 className="font-serif text-2xl sm:text-3xl lg:text-[36px] text-[#080331] font-normal tracking-[-0.025em] leading-[1.12]">
                {activeItem.title}
              </h3>
              <p className="text-sm sm:text-[15px] text-[#5a5c63] leading-relaxed max-w-xl">
                {activeItem.desc}
              </p>
            </div>

            <ul className="space-y-4 pt-4 border-t border-[#efeeeb]">
              {activeItem.highlights.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-xs sm:text-sm text-[#080331]/90 leading-snug"
                >
                  <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${activeItem.accentText}`} />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right: App UI Illustration */}
          <div className="lg:col-span-6">
            <CapabilityAppIllustration visualKey={activeItem.visualKey} />
          </div>
        </div>
      </div>
    </section>
  );
}
