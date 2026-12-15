'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  FlaskConical,
  HeartPulse,
  Lock,
  MessageSquare,
  PhoneCall,
  Pill,
  Search,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Upload,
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
