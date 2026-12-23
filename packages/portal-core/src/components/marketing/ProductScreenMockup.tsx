'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  FileText,
  FlaskConical,
  HeartPulse,
  Home,
  Lock,
  MapPin,
  MessageSquare,
  PhoneCall,
  Pill,
  Search,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Stethoscope,
  Upload,
  User,
  Video,
  Wallet,
} from 'lucide-react';
import { trackMarketingEvent } from '@manga/portal-core/lib/analytics';

/**
 * 1. Interactive 8-Symptom Mandatory Emergency Triage Gate Preview
 */
export function TriageSafetyMockup() {
  const redFlags = [
    { code: 'CHEST_PAIN_PRESSURE', label: 'Chest pain, tightness, or radiating pressure' },
    { code: 'DIFFICULTY_BREATHING', label: 'Severe difficulty breathing or shortness of breath' },
    { code: 'UNCONTROLLED_BLEEDING', label: 'Severe or uncontrolled external bleeding' },
    { code: 'STROKE_SIGNS', label: 'Sudden facial drooping, arm weakness, or slurred speech' },
    { code: 'LOSS_CONSCIOUSNESS', label: 'Loss of consciousness, fainting, or active seizure' },
    { code: 'SEVERE_ALLERGY', label: 'Severe allergic swelling of lips/tongue or throat closing' },
    { code: 'SELF_HARM', label: 'Suicidal ideation or immediate intent to self-harm' },
    { code: 'PREGNANCY_EMERGENCY', label: 'Severe abdominal pain or bleeding during pregnancy' },
  ];

  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [clearedNone, setClearedNone] = useState(false);

  const isHalted = Boolean(selectedCode);

  return (
    <div className="bg-white rounded-[24px] p-5 sm:p-7 border border-[#efeeeb] shadow-[0_14px_34px_rgba(75,68,57,0.09)] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#efeeeb]">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#ff643b] block">
            Interactive Pre-Payment Triage Gate
          </span>
          <strong className="font-serif text-xl text-[#080331] font-normal block">
            Tap any symptom below to preview our safety logic
          </strong>
        </div>
        <span className="text-[11px] font-mono bg-[#f8f3eb] text-[#080331] px-3 py-1 rounded-full border border-[#efeeeb]">
          ₦0 charged if halted
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        {redFlags.map((flag) => {
          const active = selectedCode === flag.code;
          return (
            <button
              key={flag.code}
              type="button"
              onClick={() => {
                setSelectedCode(active ? null : flag.code);
                setClearedNone(false);
                trackMarketingEvent('mockup_tab_change', {
                  mockup: 'triage_safety',
                  state: active ? 'reset' : 'halted',
                });
              }}
              className={`text-left px-3.5 py-2.5 rounded-xl border transition flex items-start gap-2 cursor-pointer ${
                active
                  ? 'bg-[#ffede8] border-[#ff643b] text-[#080331] font-semibold'
                  : 'bg-[#f8f3eb]/50 border-[#efeeeb] text-[#222326] hover:bg-[#ffede8]/40'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-sm border shrink-0 mt-0.5 flex items-center justify-center text-[10px] ${
                  active ? 'bg-[#ff643b] border-[#ff643b] text-white' : 'border-neutral-300 bg-white'
                }`}
              >
                {active ? '!' : ''}
              </span>
              <span>{flag.label}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => {
          setSelectedCode(null);
          setClearedNone(true);
          trackMarketingEvent('mockup_tab_change', { mockup: 'triage_safety', state: 'cleared' });
        }}
        className={`w-full text-left px-4 py-3 rounded-xl border text-xs font-semibold transition flex items-center justify-between cursor-pointer ${
          clearedNone && !isHalted
            ? 'bg-[#e1f4df] border-[#0f3e17] text-[#0f3e17]'
            : 'bg-[#f8f3eb] border-[#efeeeb] text-[#080331] hover:bg-[#e1f4df]/50'
        }`}
      >
        <span>None of the 8 emergency red-flag symptoms above apply to me</span>
        <CheckCircle2
          className={`w-4 h-4 shrink-0 ${
            clearedNone && !isHalted ? 'text-[#0f3e17]' : 'text-[#747679]'
          }`}
        />
      </button>

      {isHalted ? (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#ffede8] border border-[#ff643b]/45 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#ff643b]">
            <ShieldAlert className="w-4 h-4" />
            <span>Emergency Triage Halt Triggered</span>
          </div>
          <p className="text-xs text-[#080331] leading-relaxed">
            Booking and payment are halted immediately to prevent delay in emergency care. The event is logged to{' '}
            <span className="font-mono">emergency_redirect_log</span>, Ops is alerted, and one-tap ambulance dialers open below:
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <a
              href="tel:112"
              className="bg-[#ff643b] text-white px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <PhoneCall className="w-3.5 h-3.5" /> Call 112 Ambulance
            </a>
            <a
              href="tel:767"
              className="bg-white text-[#080331] border border-[#ff643b]/40 px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
            >
              767 Lagos Emergency
            </a>
          </div>
        </div>
      ) : clearedNone ? (
        <div className="p-4 rounded-2xl bg-[#e1f4df] border border-[#b1dbb8] flex flex-wrap items-center justify-between gap-2 text-xs text-[#0f3e17]">
          <span className="font-semibold inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[#0f3e17]" />
            Triage Cleared — Patient unlocked to choose Instant Lobby or Scheduled Calendar &amp; Checkout.
          </span>
        </div>
      ) : (
        <p className="text-[11px] text-[#747679]">
          Click any symptom card above to preview the Emergency Halt screen, or select &ldquo;None of the 8 emergency red-flag symptoms&rdquo; to preview clearance.
        </p>
      )}
    </div>
  );
}

/**
 * 2. Patient Care UI Showcase: Bio-Data Vault, Video/Chat + Photo Upload, Signed PDF E-Rx
 */
export function PatientCareMockup() {
  const [tab, setTab] = useState<'INTAKE' | 'ROOM' | 'RX'>('INTAKE');

  return (
    <div className="bg-white rounded-[28px] border border-[#efeeeb] shadow-[0_14px_34px_rgba(75,68,57,0.08)] overflow-hidden">
      <div className="bg-[#f8f3eb] px-5 py-3.5 border-b border-[#efeeeb] flex flex-wrap items-center justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#080331]">
          Live Patient Portal UI Preview
        </span>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'INTAKE', label: '1. Medical Bio-Data' },
              { id: 'ROOM', label: '2. Video / Chat & Photo' },
              { id: 'RX', label: '3. PDF E-Prescription' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                trackMarketingEvent('mockup_tab_change', { mockup: 'patient_care', tab: item.id });
              }}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                tab === item.id
                  ? 'bg-[#0a3922] text-white'
                  : 'bg-white text-[#747679] border border-[#efeeeb] hover:text-[#080331]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 sm:p-8">
        {tab === 'INTAKE' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 text-xs">
            <div className="md:col-span-5 bg-[#f8f3eb] rounded-2xl p-5 border border-[#efeeeb] space-y-3">
              <div className="flex items-center justify-between">
                <strong className="font-serif text-lg text-[#080331] font-normal">
                  Bio-Data Summary
                </strong>
                <span className="font-mono text-[10px] bg-white px-2.5 py-1 rounded-full border border-[#efeeeb]">
                  PAT-48291
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-white rounded-xl p-2.5 border border-[#efeeeb]">
                  <span className="text-[10px] text-[#747679] block">Blood Group</span>
                  <strong className="text-[#080331]">O Positive (O+)</strong>
                </div>
                <div className="bg-white rounded-xl p-2.5 border border-[#efeeeb]">
                  <span className="text-[10px] text-[#747679] block">Genotype</span>
                  <strong className="text-[#080331]">AA</strong>
                </div>
              </div>
              <div className="bg-white rounded-xl p-2.5 border border-[#efeeeb]">
                <span className="text-[10px] text-[#747679] block">Preferred Language(s)</span>
                <strong className="text-[#080331]">English, Yoruba</strong>
              </div>
            </div>

            <div className="md:col-span-7 space-y-3">
              <div className="p-4 rounded-2xl bg-[#ffede8] border border-[#ff643b]/35 flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 text-[#ff643b] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#080331] block">
                    Drug Allergy Flagged Before Consult
                  </strong>
                  <span className="text-[#5a5c63]">
                    Penicillin — Severity: <strong className="text-[#ff643b]">Severe / Anaphylaxis</strong>. Automatically pinned inside clinician EHR workspace.
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-[#ebf0f8] border border-[#4865ff]/20">
                  <strong className="text-[#080331] block mb-1">Chronic Conditions</strong>
                  <span className="text-[#5a5c63]">Mild Intermittent Asthma (Diagnosed 2019)</span>
                </div>
                <div className="p-4 rounded-2xl bg-[#e1f4df] border border-[#b1dbb8]">
                  <strong className="text-[#0f3e17] block mb-1">Current Medications</strong>
                  <span className="text-[#0f3e17]">Salbutamol Inhaler PRN</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'ROOM' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 text-xs">
            <div className="md:col-span-7 bg-[#080331] text-white rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#31ce01]">
                  <Video className="w-3.5 h-3.5" /> Encrypted Video / Audio / Chat
                </span>
                <span className="font-mono text-[11px] bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-full font-semibold">
                  09:45 left
                </span>
              </div>
              <div className="bg-white/10 rounded-xl p-4 space-y-2">
                <strong className="block font-serif text-lg font-normal text-white">
                  3G Network? Drop cleanly to Audio or Text Chat.
                </strong>
                <p className="text-white/75 leading-relaxed">
                  Consultations maintain encrypted WebSocket chat and file attachments even when mobile bandwidth fluctuates across Nigerian networks.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="bg-white/15 px-3 py-1.5 rounded-full inline-flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-[#31ce01]" /> skin-rash-photo.jpg attached
                </span>
                <span className="bg-white/15 px-3 py-1.5 rounded-full inline-flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-[#4865ff]" /> Live Chat Synced
                </span>
              </div>
            </div>

            <div className="md:col-span-5 bg-[#f8f3eb] rounded-2xl p-5 border border-[#efeeeb] space-y-3">
              <strong className="font-serif text-lg text-[#080331] font-normal block">
                Structured Session Continuity
              </strong>
              <ul className="space-y-2 text-[#5a5c63]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
                  <span>Automatic closing reminders at 10m, 5m, and 30s countdown.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
                  <span>Post-visit option to book a 14-day discounted follow-up.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0f3e17] shrink-0 mt-0.5" />
                  <span>All session notes archived inside your Health Records timeline.</span>
                </li>
              </ul>
            </div>
          </div>
        )}

        {tab === 'RX' && (
          <div className="bg-[#f8f3eb] rounded-2xl p-5 sm:p-6 border border-[#efeeeb] space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-200">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17] block">
                  Signed Digital E-Prescription PDF
                </span>
                <strong className="font-serif text-xl text-[#080331] font-normal">
                  Patient: PAT-48291 • Prescriber: Dr. Chidi Sani (MDCN-78320)
                </strong>
              </div>
              <span className="bg-[#e1f4df] text-[#0f3e17] px-3 py-1 rounded-full font-semibold">
                Pharmacy Verified
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-white rounded-xl p-3.5 border border-[#efeeeb]">
                <strong className="text-[#080331] block">1. Loratadine 10mg Tablet</strong>
                <span className="text-[#747679]">1 tab Once Daily (OD) • 7 Days</span>
              </div>
              <div className="bg-white rounded-xl p-3.5 border border-[#efeeeb]">
                <strong className="text-[#080331] block">2. Hydrocortisone 1% Cream</strong>
                <span className="text-[#747679]">Apply thinly Twice Daily (BD) • 5 Days</span>
              </div>
            </div>

            <p className="text-[11px] text-[#0f3e17] flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              <span>
                Present your Patient ID (<span className="font-mono font-bold">PAT-48291</span>) at any partner pharmacy on <span className="font-mono">partner.mangahealthcare.com</span> or download the signed PDF.
              </span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * 3. Transparent Paystack / Flutterwave Checkout & Follow-Up Fee Mockup
 */
export function NigerianCheckoutMockup() {
  const [specialtyType, setSpecialtyType] = useState<'GP' | 'MENTAL'>('GP');
  const [visitType, setVisitType] = useState<'STANDARD' | 'FOLLOWUP'>('STANDARD');
  const [channel, setChannel] = useState<'CARD' | 'TRANSFER' | 'USSD'>('CARD');

  const fee =
    specialtyType === 'GP'
      ? visitType === 'STANDARD'
        ? 10000
        : 5000
      : visitType === 'STANDARD'
      ? 15000
      : 7500;

  return (
    <div className="bg-white rounded-[28px] p-6 sm:p-8 border border-[#efeeeb] shadow-[0_14px_34px_rgba(75,68,57,0.08)] space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#efeeeb]">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#4865ff] block">
            Pay-Per-Consultation NGN Estimator
          </span>
          <strong className="font-serif text-2xl text-[#080331] font-normal">
            Zero Subscriptions in Beta
          </strong>
        </div>
        <span className="font-serif text-3xl text-[#0a3922]">
          ₦{fee.toLocaleString('en-NG')}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-[#747679] block">Clinician Track</span>
          <div className="grid grid-cols-2 gap-1.5 bg-[#f8f3eb] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setSpecialtyType('GP');
                trackMarketingEvent('pricing_interaction', { track: 'GP', visitType });
              }}
              className={`py-2 rounded-lg font-semibold transition cursor-pointer ${
                specialtyType === 'GP' ? 'bg-white text-[#080331] shadow-xs' : 'text-[#747679]'
              }`}
            >
              General Physician
            </button>
            <button
              type="button"
              onClick={() => {
                setSpecialtyType('MENTAL');
                trackMarketingEvent('pricing_interaction', { track: 'MENTAL', visitType });
              }}
              className={`py-2 rounded-lg font-semibold transition cursor-pointer ${
                specialtyType === 'MENTAL' ? 'bg-white text-[#080331] shadow-xs' : 'text-[#747679]'
              }`}
            >
              Therapy / Psych
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-[#747679] block">Visit Continuity</span>
          <div className="grid grid-cols-2 gap-1.5 bg-[#f8f3eb] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setVisitType('STANDARD');
                trackMarketingEvent('pricing_interaction', { track: specialtyType, visit: 'STANDARD' });
              }}
              className={`py-2 rounded-lg font-semibold transition cursor-pointer ${
                visitType === 'STANDARD' ? 'bg-white text-[#080331] shadow-xs' : 'text-[#747679]'
              }`}
            >
              Standard Consult
            </button>
            <button
              type="button"
              onClick={() => {
                setVisitType('FOLLOWUP');
                trackMarketingEvent('pricing_interaction', { track: specialtyType, visit: 'FOLLOWUP' });
              }}
              className={`py-2 rounded-lg font-semibold transition cursor-pointer ${
                visitType === 'FOLLOWUP'
                  ? 'bg-[#e1f4df] text-[#0f3e17] shadow-xs'
                  : 'text-[#747679]'
              }`}
            >
              14-Day Follow-Up
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-[11px] font-semibold text-[#747679] block">
          Supported Nigerian Checkout Channels (Paystack &amp; Flutterwave)
        </span>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'CARD', label: 'Card', icon: CreditCard },
              { id: 'TRANSFER', label: 'Bank Transfer', icon: Building2 },
              { id: 'USSD', label: 'USSD (*737#)', icon: Smartphone },
            ] as const
          ).map((ch) => {
            const Icon = ch.icon;
            const active = channel === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  setChannel(ch.id);
                  trackMarketingEvent('pricing_interaction', { channel: ch.id });
                }}
                className={`p-3 rounded-xl border text-left flex items-center gap-2 font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#ebf0f8] border-[#4865ff] text-[#080331]'
                    : 'bg-[#f8f3eb]/40 border-[#efeeeb] text-[#747679]'
                }`}
              >
                <Icon className="w-4 h-4 text-[#4865ff] shrink-0" />
                <span>{ch.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * 4. Clinician Split-Screen SOAP EHR + Bevel Biweekly Payout Ledger Mockup
 */
export function DoctorEhrLedgerMockup() {
  return (
    <div className="bg-[#b6ced5] rounded-[28px] p-5 sm:p-8 border border-[#080331]/10 grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
      <div className="lg:col-span-7 bg-white rounded-2xl p-5 sm:p-6 shadow-xs border border-[#efeeeb] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#efeeeb]">
          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full">
            Structured SOAP Consultation EHR
          </span>
          <span className="font-mono text-[10px] text-[#747679]">PAT-48291 • Auto-Timestamped</span>
        </div>

        <div className="p-3 rounded-xl bg-[#ffede8] border border-[#ff643b]/35 flex items-center gap-2 text-[#080331]">
          <HeartPulse className="w-4 h-4 text-[#ff643b] shrink-0" />
          <span>
            <strong>Pinned Allergy Alert:</strong> Severe Penicillin allergy • Asthma PRN inhaler
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-[#f8f3eb] border border-[#efeeeb]">
            <strong className="text-[#080331] block">Chief Complaint</strong>
            <span className="text-[#5a5c63]">Pruritic erythematous forearm rash × 3 days</span>
          </div>
          <div className="p-3 rounded-xl bg-[#f8f3eb] border border-[#efeeeb]">
            <strong className="text-[#080331] block">Body of Hx (HPI)</strong>
            <span className="text-[#5a5c63]">No fever or mucosal swelling; photo uploaded</span>
          </div>
          <div className="p-3 rounded-xl bg-[#f8f3eb] border border-[#efeeeb]">
            <strong className="text-[#080331] block">Assessment</strong>
            <span className="text-[#5a5c63]">Acute contact dermatitis (non-infective)</span>
          </div>
          <div className="p-3 rounded-xl bg-[#f8f3eb] border border-[#efeeeb]">
            <strong className="text-[#080331] block">Plan &amp; PDF E-Rx</strong>
            <span className="text-[#0f3e17] font-semibold">PDF Rx + 14-day review issued</span>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 bg-[#ebf0f8] rounded-2xl p-5 sm:p-6 border border-[#4865ff]/25 flex flex-col justify-between space-y-4">
        <div className="space-y-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#4865ff] inline-flex items-center gap-1">
            <Wallet className="w-3.5 h-3.5" /> Biweekly Payout Ledger
          </span>
          <div className="font-serif text-3xl text-[#080331] font-normal">₦210,000 Accrued</div>
          <p className="text-[11px] text-[#5a5c63]">
            28 documented consultations this cycle • Payout directly to NUBAN-verified bank account
          </p>
        </div>

        <div className="space-y-2">
          <div className="bg-white rounded-xl p-3 border border-white flex items-center justify-between">
            <div>
              <strong className="text-[#080331] block">Current Biweekly Cycle</strong>
              <span className="text-[11px] text-[#747679]">1st – 15th Settlement</span>
            </div>
            <span className="bg-[#e1f4df] text-[#0f3e17] px-2.5 py-1 rounded-full font-mono text-[10px] font-bold">
              ACCRUED
            </span>
          </div>
          <div className="bg-white rounded-xl p-3 border border-white flex items-center justify-between">
            <div>
              <strong className="text-[#080331] block">Prior Cycle Settled</strong>
              <span className="text-[11px] text-[#747679]">₦195,000 • GTBank NUBAN</span>
            </div>
            <span className="bg-[#0a3922] text-white px-2.5 py-1 rounded-full font-mono text-[10px] font-bold">
              PAID_BIWEEKLY
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 5. Role-Scoped Partner Counter Lookup Preview (Pharmacy, Lab, Radiology, Referral Hospital)
 */
export function PartnerLookupMockup() {
  const [facilityTab, setFacilityTab] = useState<'PHARMACY' | 'LAB' | 'RADIOLOGY' | 'HOSPITAL'>(
    'PHARMACY',
  );

  return (
    <div className="bg-white rounded-[28px] p-6 sm:p-8 border border-[#efeeeb] shadow-[0_14px_34px_rgba(75,68,57,0.08)] space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#efeeeb]">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] block">
            Zero-Integration Counter Verification
          </span>
          <strong className="font-serif text-xl text-[#080331] font-normal">
            Preview Role-Scoped Visibility by Partner Facility Type
          </strong>
        </div>
        <div className="flex items-center gap-2 border border-neutral-200 rounded-xl px-3 py-2 bg-[#f8f3eb]/60 font-mono font-bold text-[#080331]">
          <Search className="w-3.5 h-3.5 text-[#0f3e17]" />
          <span>PAT-48291</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'PHARMACY', label: 'Retail Pharmacy', icon: Pill },
            { id: 'LAB', label: 'Diagnostic Lab', icon: FlaskConical },
            { id: 'RADIOLOGY', label: 'Radiology Center', icon: FileText },
            { id: 'HOSPITAL', label: 'Referral Hospital', icon: Building2 },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = facilityTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setFacilityTab(item.id);
                trackMarketingEvent('mockup_tab_change', {
                  mockup: 'partner_lookup',
                  facility: item.id,
                });
              }}
              className={`px-3.5 py-2 rounded-full font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
                active
                  ? 'bg-[#0a3922] text-white'
                  : 'bg-[#f8f3eb] text-[#080331] hover:bg-[#e1f4df]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="bg-[#f8f3eb] rounded-2xl p-5 border border-[#efeeeb] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-[#080331]">
            Amaka Fatima Adeleke (<span className="font-mono">PAT-48291</span>)
          </strong>
          <span className="bg-[#e1f4df] text-[#0f3e17] px-2.5 py-0.5 rounded-full font-semibold">
            Prescriber: Dr. Chidi Sani (MDCN-78320)
          </span>
        </div>

        {facilityTab === 'PHARMACY' && (
          <div className="bg-white rounded-xl p-4 border border-[#efeeeb] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <strong className="text-[#080331] block">Active Medication Order Only</strong>
              <span className="text-[#5a5c63]">
                Loratadine 10mg OD (7 days) • Hydrocortisone 1% Cream BD (5 days)
              </span>
            </div>
            <span className="bg-[#4865ff] text-white px-4 py-2 rounded-full font-semibold shrink-0 text-center">
              Confirm Medication Dispensed
            </span>
          </div>
        )}

        {(facilityTab === 'LAB' || facilityTab === 'RADIOLOGY') && (
          <div className="bg-white rounded-xl p-4 border border-[#efeeeb] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <strong className="text-[#080331] block">
                {facilityTab === 'LAB'
                  ? 'Diagnostic Laboratory Requisition Only'
                  : 'Radiology / Imaging Request Only'}
              </strong>
              <span className="text-[#5a5c63]">
                {facilityTab === 'LAB'
                  ? 'Full Blood Count (FBC), Malaria Parasite (MP), Fasting Lipid Panel'
                  : 'Chest X-Ray PA View — Clinical indication: Persistent productive cough'}
              </span>
            </div>
            <span className="bg-[#0a3922] text-white px-4 py-2 rounded-full font-semibold shrink-0 text-center">
              Upload Diagnostic Result PDF
            </span>
          </div>
        )}

        {facilityTab === 'HOSPITAL' && (
          <div className="bg-white rounded-xl p-4 border border-[#efeeeb] space-y-2">
            <strong className="text-[#080331] block">
              Full Accredited Referral Continuity View
            </strong>
            <span className="text-[#5a5c63] block">
              Specialist Referral Note, Active E-Prescriptions, Lab/Imaging Orders, and Documented Allergy Alerts unlocked for in-person admission.
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#0f3e17] pt-1">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Lock className="w-3.5 h-3.5" />
            Private mental health therapy notes remain strictly shielded under NDPR need-to-know rules.
          </span>
          <span className="font-mono text-[10px] text-[#747679]">Logged to audit_log</span>
        </div>
      </div>
    </div>
  );
}

/**
 * 6. Populated Patient App Dashboard Preview (models real PortalAppShell + /home/page.tsx)
 * Zero empty states — shows active upcoming appointment, live lobby, active Rx, follow-up, and PAT-ID.
 */
export function PatientDashboardPreviewMockup() {
  return (
    <div
      aria-label="Manga Healthcare Patient Portal Dashboard Preview"
      className="w-full max-w-6xl mx-auto rounded-[24px] bg-[#f8f3eb] border border-[#e3ddd2] shadow-[0_24px_60px_rgba(75,68,57,0.12)] overflow-hidden text-left"
    >
      <div className="flex min-h-[500px]">
        {/* Left Collapsed Navigation Rail */}
        <aside
          aria-hidden="true"
          className="hidden sm:flex flex-col justify-between w-[64px] bg-white border-r border-[#efeeeb] py-4 items-center shrink-0"
        >
          <div className="flex flex-col items-center gap-5">
            <div className="w-9 h-9 rounded-full bg-[#0a3922] text-[#e1f4df] flex items-center justify-center font-serif text-lg">
              M
            </div>
            <div className="flex flex-col items-center gap-2">
              <span className="w-10 h-10 rounded-xl bg-[#0a3922] text-white flex items-center justify-center shadow-xs">
                <Home className="w-4 h-4" />
              </span>
              <span className="w-10 h-10 rounded-xl text-[#747679] flex items-center justify-center">
                <Calendar className="w-4 h-4" />
              </span>
              <span className="w-10 h-10 rounded-xl text-[#747679] flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </span>
              <span className="w-10 h-10 rounded-xl text-[#747679] flex items-center justify-center">
                <User className="w-4 h-4" />
              </span>
            </div>
          </div>

          <div className="w-9 h-9 rounded-full bg-[#e1f4df] text-[#0f3e17] text-[11px] font-bold flex items-center justify-center border border-[#b1dbb8]">
            AA
          </div>
        </aside>

        {/* Right Main Workspace Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Sticky-Style Top Portal Bar */}
          <div className="h-14 bg-white/95 border-b border-[#efeeeb] px-4 sm:px-6 flex items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-3.5 h-3.5 text-[#747679] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <div className="w-full h-8 rounded-full border border-[#efeeeb] bg-[#f8f3eb] pl-8 pr-11 flex items-center text-[11px] text-[#747679] truncate">
                Search doctors, bookings, prescriptions...
              </div>
              <span className="hidden md:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 text-[9px] font-mono text-[#747679] border border-[#e3ddd2] px-1.5 py-0.5 rounded bg-white">
                ⌘K
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden md:inline-flex items-center gap-1.5 bg-[#ff643b] text-white px-3.5 py-1.5 rounded-full text-[11px] font-semibold">
                <Stethoscope className="w-3 h-3" />
                <span>Talk to Doctor</span>
              </span>
              <span className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#f8f3eb] border border-[#efeeeb] text-[11px] font-medium text-[#080331]">
                <MapPin className="w-3 h-3 text-[#ff643b]" />
                <span>Lagos, Lagos</span>
              </span>
              <span className="relative w-8 h-8 rounded-full bg-[#f8f3eb] border border-[#efeeeb] flex items-center justify-center text-[#080331]">
                <Bell className="w-3.5 h-3.5" />
                <span className="w-2 h-2 rounded-full bg-[#ff643b] absolute top-1.5 right-1.5" />
              </span>
            </div>
          </div>

          {/* Populated Dashboard Content */}
          <div className="p-4 sm:p-6 space-y-4">
            {/* Welcome Row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-semibold text-[#0f3e17]">
                  Welcome, Amaka Fatima Adeleke (PAT-48291)
                </span>
                <span className="text-[10px] font-medium text-[#080331] bg-white px-2.5 py-0.5 rounded-full border border-[#efeeeb]">
                  O+ / AA • Penicillin Allergy Pinned
                </span>
              </div>
              <span className="text-[11px] font-semibold text-[#4865ff]">
                NDPR Consent Active
              </span>
            </div>

            {/* Upcoming Consultation Banner */}
            <div className="bg-[#ebf0f8] rounded-xl p-4 sm:p-5 border border-[#4865ff]/25 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-[#4865ff] text-white flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider bg-white text-[#4865ff] px-2.5 py-0.5 rounded-full">
                      Upcoming Consultation (CONFIRMED)
                    </span>
                    <span className="text-[10px] font-semibold text-[#0f3e17] bg-[#e1f4df] px-2 py-0.5 rounded-full">
                      45m Reminder Set
                    </span>
                  </div>
                  <p className="font-serif text-lg sm:text-xl text-[#080331] font-normal leading-snug">
                    Dr. Chidi Sani (DOC-7832) • General Practitioner
                  </p>
                  <p className="text-[11px] text-[#5a5c63]">
                    Today, 14:30 WAT • Scheduled Video / Audio / Chat Slot
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="bg-white text-[#080331] border border-[#d6ddec] px-3.5 py-2 rounded-full text-[11px] font-semibold">
                  Manage
                </span>
                <span className="bg-[#080331] text-white px-4 py-2 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5">
                  <span>Enter Waiting Room</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>

            {/* Action Cards Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 bg-[#0a3922] rounded-xl p-5 sm:p-6 text-white flex flex-col justify-between gap-4 border border-[#0f3e17]">
                <div className="space-y-2.5">
                  <div className="inline-flex items-center gap-2 bg-white/10 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider text-[#d2f2e3]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#31ce01]" />
                    <span>Instant Lobby Active • 6 Online • 1 Waiting • ~3 min wait</span>
                  </div>
                  <h3 className="font-serif text-2xl sm:text-3xl font-normal leading-tight text-white">
                    Talk to Doctor Now
                  </h3>
                  <p className="text-xs text-[#cfe7d3] leading-relaxed max-w-md">
                    Enter the live triage queue for everyday symptoms. Mandatory 8-point safety check runs before payment.
                  </p>
                </div>
                <div>
                  <span className="bg-[#ff643b] text-white px-5 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1.5">
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>Start Safety Triage &amp; Join Lobby</span>
                  </span>
                </div>
              </div>

              <div className="lg:col-span-5 bg-white rounded-xl p-5 border border-[#efeeeb] flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <h3 className="font-serif text-xl sm:text-2xl text-[#080331] font-normal leading-snug">
                    Book Clinical / Therapy Session
                  </h3>
                  <p className="text-[11px] text-[#747679] leading-relaxed">
                    Browse MDCN, CPCN, and NACP verified specialists filtered by language and protected slots.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-semibold">
                    <span className="px-2.5 py-1 rounded-full bg-[#ebf0f8] text-[#4865ff]">Psychiatry</span>
                    <span className="px-2.5 py-1 rounded-full bg-[#e1f4df] text-[#0f3e17]">Counselling</span>
                    <span className="px-2.5 py-1 rounded-full bg-[#f8f3eb] text-[#080331]">English / Yoruba</span>
                  </div>
                </div>
                <div className="w-full bg-[#f8f3eb] text-[#080331] border border-[#080331]/15 px-4 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#0f3e17]" />
                  <span>Book a Session</span>
                </div>
              </div>
            </div>

            {/* Active Prescriptions, Follow-Up & Patient ID Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-8 bg-white rounded-xl p-5 border border-[#efeeeb] space-y-3.5">
                <div className="flex items-center justify-between pb-2.5 border-b border-neutral-100">
                  <h4 className="font-serif text-lg sm:text-xl text-[#080331] font-normal">
                    Active Medications &amp; Clinical Reviews
                  </h4>
                  <span className="text-[11px] font-semibold text-[#4865ff]">
                    All Records →
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-[#f8f3eb]/55 border border-[#efeeeb] space-y-2">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-mono font-bold text-[#080331] bg-white px-2 py-0.5 rounded border border-neutral-200">
                        RX-99041BD2
                      </span>
                      <span className="font-semibold text-[#0f3e17] bg-[#e1f4df] px-2 py-0.5 rounded-full">
                        Active Rx
                      </span>
                    </div>
                    <strong className="block font-serif text-base text-[#080331] font-normal leading-snug">
                      Loratadine 10mg, Hydrocortisone 1%
                    </strong>
                    <span className="text-[10px] text-[#747679] block">
                      Signed by Dr. Chidi Sani (MDCN-78320)
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0a3922]">
                      <Download className="w-3 h-3" />
                      <span>Download Signed PDF</span>
                    </span>
                  </div>

                  <div className="p-3.5 rounded-lg bg-[#e1f4df]/55 border border-[#b1dbb8] flex flex-col justify-between gap-2">
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17]">
                        <Sparkles className="w-3 h-3 text-[#31ce01]" />
                        <span>14-Day Follow-Up Eligible (₦5,000)</span>
                      </span>
                      <strong className="block font-serif text-base text-[#080331] font-normal leading-snug">
                        Follow up with Dr. Chidi Sani
                      </strong>
                      <span className="text-[10px] text-[#5a5c63] block">
                        Completed 4 days ago • 50% continuity discount
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0a3922]">
                      <span>Book Follow-Up Visit</span>
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 bg-white rounded-xl p-5 border border-[#efeeeb] flex flex-col justify-between gap-3">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#31ce01]" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#080331]">
                      Your Patient ID
                    </span>
                  </div>
                  <div className="font-mono text-2xl font-bold text-[#080331] bg-[#f8f3eb] px-3 py-2.5 rounded-lg border border-neutral-200 text-center">
                    PAT-48291
                  </div>
                  <p className="text-[11px] text-[#747679] leading-relaxed">
                    Verified for instant counter lookup at accredited Manga Pharmacies &amp; Labs.
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-[#4865ff]">
                  Manage Bio-Data &amp; Allergies →
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 7. Populated Clinician Workspace Dashboard Preview (Doctor Portal /features)
 */
export function DoctorWorkspacePreviewMockup() {
  return (
    <div
      aria-label="Manga Healthcare Clinician Workspace Preview"
      className="w-full max-w-6xl mx-auto rounded-[24px] bg-[#f8f3eb] border border-[#e3ddd2] shadow-[0_24px_60px_rgba(75,68,57,0.12)] overflow-hidden text-left"
    >
      <div className="flex min-h-[430px]">
        <aside
          aria-hidden="true"
          className="hidden sm:flex flex-col justify-between w-[64px] bg-white border-r border-[#efeeeb] py-4 items-center shrink-0"
        >
          <div className="flex flex-col items-center gap-5">
            <div className="w-9 h-9 rounded-full bg-[#0a3922] text-[#e1f4df] flex items-center justify-center font-serif text-lg">
              M
            </div>
            <div className="flex flex-col items-center gap-2">
              <span className="w-10 h-10 rounded-xl bg-[#0a3922] text-white flex items-center justify-center">
                <Stethoscope className="w-4 h-4" />
              </span>
              <span className="w-10 h-10 rounded-xl text-[#747679] flex items-center justify-center">
                <Calendar className="w-4 h-4" />
              </span>
              <span className="w-10 h-10 rounded-xl text-[#747679] flex items-center justify-center">
                <ClipboardList className="w-4 h-4" />
              </span>
              <span className="w-10 h-10 rounded-xl text-[#747679] flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </span>
            </div>
          </div>
          <div className="w-9 h-9 rounded-full bg-[#ebf0f8] text-[#4865ff] text-[11px] font-bold flex items-center justify-center border border-[#4865ff]/20">
            CS
          </div>
        </aside>

        <div className="flex-1 min-w-0 flex flex-col">
          <div className="h-14 bg-white border-b border-[#efeeeb] px-4 sm:px-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <strong className="font-serif text-lg text-[#080331] font-normal">
                Dr. Chidi Sani
              </strong>
              <span className="font-mono text-[10px] bg-[#e1f4df] text-[#0f3e17] px-2.5 py-0.5 rounded-full font-bold border border-[#b1dbb8]">
                DOC-7832 • VERIFIED
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              <span className="hidden md:inline-flex items-center gap-2 bg-[#f8f3eb] px-3 py-1 rounded-full border border-[#e3ddd2] font-semibold text-[#080331]">
                <span>Pause Consultation</span>
                <span className="w-6 h-3.5 rounded-full bg-[#cbd5e1] p-0.5 flex items-center justify-start">
                  <span className="w-2.5 h-2.5 rounded-full bg-white" />
                </span>
              </span>
              <span className="w-2 h-2 rounded-full bg-[#31ce01]" />
              <span className="font-semibold text-[#0f3e17]">Live</span>
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="bg-[#0a3922] text-white rounded-xl p-4 space-y-1">
                <span className="text-[10px] uppercase tracking-wider text-[#d2f2e3]">
                  Instant Lobby Queue
                </span>
                <div className="font-serif text-2xl font-normal">2 Waiting (Cleared)</div>
                <span className="text-[10px] text-[#cfe7d3]">All passed 8-point safety gate</span>
              </div>
              <div className="bg-white rounded-xl p-4 border border-[#efeeeb] space-y-1">
                <span className="text-[10px] uppercase tracking-wider text-[#4865ff] font-semibold">
                  Next Scheduled Visit
                </span>
                <div className="font-serif text-2xl text-[#080331] font-normal">14:30 WAT</div>
                <span className="text-[10px] text-[#747679]">PAT-48291 • Follow-up Review</span>
              </div>
              <div className="bg-[#ebf0f8] rounded-xl p-4 border border-[#4865ff]/25 space-y-1">
                <span className="text-[10px] uppercase tracking-wider text-[#4865ff] font-semibold">
                  Current Biweekly Ledger
                </span>
                <div className="font-serif text-2xl text-[#080331] font-normal">₦210,000</div>
                <span className="font-mono text-[10px] text-[#0f3e17] font-bold">
                  ACCRUED • 28 encounters
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
              <div className="lg:col-span-5 bg-white rounded-xl p-4 border border-[#efeeeb] space-y-2.5">
                <div className="flex items-center justify-between">
                  <strong className="text-[#080331]">Pinned Patient Snapshot</strong>
                  <span className="font-mono text-[10px] bg-[#f8f3eb] px-2 py-0.5 rounded-full">
                    PAT-48291
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-[#ffede8] border border-[#ff643b]/35 text-[11px] flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#ff643b] shrink-0" />
                  <span><strong>Severe Allergy:</strong> Penicillin (Anaphylaxis)</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  <div className="bg-[#f8f3eb] p-2 rounded-lg">
                    <span className="text-[#747679] block">Blood / Genotype</span>
                    <strong className="text-[#080331]">O+ / AA</strong>
                  </div>
                  <div className="bg-[#f8f3eb] p-2 rounded-lg">
                    <span className="text-[#747679] block">Condition</span>
                    <strong className="text-[#080331]">Mild Asthma</strong>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 bg-[#b6ced5]/45 rounded-xl p-4 border border-[#080331]/10 space-y-2.5">
                <div className="flex items-center justify-between">
                  <strong className="text-[#080331]">Split-Screen SOAP Consultation EHR</strong>
                  <span className="bg-[#e1f4df] text-[#0f3e17] px-2 py-0.5 rounded-full text-[10px] font-semibold">
                    MDCN Audit Ready
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="bg-white p-2.5 rounded-lg border border-white">
                    <strong className="block text-[10px] text-[#747679] uppercase">Chief Complaint</strong>
                    <span>Pruritic forearm rash × 3 days</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-white">
                    <strong className="block text-[10px] text-[#747679] uppercase">Assessment &amp; Plan</strong>
                    <span>Acute contact dermatitis • PDF E-Rx</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[10px] text-[#080331]/75 font-mono">
                    start_time logged • 30s heartbeat active
                  </span>
                  <span className="bg-[#0a3922] text-white px-3.5 py-1.5 rounded-full text-[10px] font-semibold">
                    Generate PDF E-Rx &amp; Referral
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 8. Populated Partner Counter Workspace Preview (Partner Portal /features)
 */
export function PartnerWorkspacePreviewMockup() {
  return (
    <div
      aria-label="Manga Healthcare Partner Counter Workspace Preview"
      className="w-full max-w-6xl mx-auto rounded-[24px] bg-[#f8f3eb] border border-[#e3ddd2] shadow-[0_24px_60px_rgba(75,68,57,0.12)] overflow-hidden text-left"
    >
      <div className="h-14 bg-white border-b border-[#efeeeb] px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#0a3922] text-[#e1f4df] flex items-center justify-center font-serif text-base">
            M
          </div>
          <div className="leading-tight">
            <strong className="text-xs text-[#080331] block">MedPlus Pharmacy Lekki</strong>
            <span className="font-mono text-[10px] text-[#747679]">PRT-2041 • PCN Accredited</span>
          </div>
        </div>
        <span className="bg-[#e1f4df] text-[#0f3e17] border border-[#b1dbb8] px-3 py-1 rounded-full text-[10px] font-semibold">
          VERIFIED
        </span>
      </div>

      <div className="p-4 sm:p-6 space-y-4 text-xs">
        <div className="bg-white rounded-xl p-4 border border-[#efeeeb] flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1 flex items-center gap-2.5 bg-[#f8f3eb] border border-[#0a3922]/25 rounded-xl px-3.5 py-2.5 font-mono font-bold text-[#080331]">
            <Search className="w-4 h-4 text-[#0f3e17]" />
            <span>PAT-48291</span>
          </div>
          <span className="bg-[#0a3922] text-white px-5 py-2.5 rounded-xl font-semibold text-center shrink-0">
            Verify Active Orders
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-white rounded-xl p-5 border border-[#b1dbb8] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-neutral-100">
              <div>
                <strong className="font-serif text-lg text-[#080331] font-normal block">
                  Amaka Fatima Adeleke (PAT-48291)
                </strong>
                <span className="text-[10px] text-[#0f3e17] font-semibold">
                  Prescriber: Dr. Chidi Sani • MDCN-78320
                </span>
              </div>
              <span className="bg-[#ebf0f8] text-[#4865ff] px-2.5 py-0.5 rounded-full text-[10px] font-semibold">
                E-Rx Scope Only
              </span>
            </div>
            <div className="space-y-2">
              <div className="p-3 rounded-lg bg-[#f8f3eb] flex items-center justify-between">
                <div>
                  <strong className="text-[#080331] block">1. Loratadine 10mg Tablet</strong>
                  <span className="text-[10px] text-[#747679]">1 tab Once Daily (OD) • 7 Days</span>
                </div>
                <span className="text-[10px] font-semibold text-[#0f3e17]">Dispense Ready</span>
              </div>
              <div className="p-3 rounded-lg bg-[#f8f3eb] flex items-center justify-between">
                <div>
                  <strong className="text-[#080331] block">2. Hydrocortisone 1% Cream</strong>
                  <span className="text-[10px] text-[#747679]">Apply thinly Twice Daily (BD) • 5 Days</span>
                </div>
                <span className="text-[10px] font-semibold text-[#0f3e17]">Dispense Ready</span>
              </div>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-[10px] text-[#0f3e17] inline-flex items-center gap-1">
                <Lock className="w-3 h-3" /> Therapy notes shielded under NDPR
              </span>
              <span className="bg-[#4865ff] text-white px-4 py-1.5 rounded-full text-[10px] font-semibold">
                Confirm Dispensed
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#0a3922] text-white rounded-xl p-5 space-y-3">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#b1dbb8] block">
              Immutable NDPR audit_log
            </span>
            <div className="space-y-2 font-mono text-[10px]">
              <div className="bg-white/10 rounded-lg p-2.5 flex items-center justify-between">
                <span className="text-[#31ce01]">LOOKUP_VERIFIED</span>
                <span>PAT-48291</span>
              </div>
              <div className="bg-white/10 rounded-lg p-2.5 flex items-center justify-between">
                <span className="text-[#e1f4df]">SCOPE_ENFORCED</span>
                <span>E_RX_ONLY</span>
              </div>
              <div className="bg-white/10 rounded-lg p-2.5 flex items-center justify-between">
                <span className="text-[#cfe7d3]">COUNTER_FEE</span>
                <span>₦0 BETA</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
