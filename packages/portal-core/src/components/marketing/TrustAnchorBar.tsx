'use client';

import React from 'react';
import { CreditCard, FileCheck2, Lock, ShieldAlert, ShieldCheck, Wallet } from 'lucide-react';

export function TrustAnchorBar({
  role = 'patient',
}: {
  role?: 'patient' | 'doctor' | 'partner';
}) {
  const items =
    role === 'doctor'
      ? [
          {
            icon: ShieldCheck,
            accent: 'text-[#0f3e17] bg-[#e1f4df]',
            title: 'MDCN, CPCN & NACP Vetted',
            desc: 'Practitioners verified prior to activation',
          },
          {
            icon: ShieldAlert,
            accent: 'text-[#ff643b] bg-[#ffede8]',
            title: '8-Point Pre-Screened Lobby',
            desc: 'Emergencies routed to 112 before queueing',
          },
          {
            icon: Wallet,
            accent: 'text-[#4865ff] bg-[#ebf0f8]',
            title: 'Biweekly NGN Bank Payouts',
            desc: 'Automated 14-day ACCRUED ledger cycles',
          },
          {
            icon: Lock,
            accent: 'text-[#080331] bg-[#f8f3eb]',
            title: 'NDPA / NDPR Audit Trail',
            desc: 'Structured SOAP + encrypted records',
          },
        ]
      : role === 'partner'
      ? [
          {
            icon: ShieldCheck,
            accent: 'text-[#0f3e17] bg-[#e1f4df]',
            title: 'PCN, MLSCN & HEFAMAA Aligned',
            desc: 'Accredited pharmacy, lab & clinic network',
          },
          {
            icon: FileCheck2,
            accent: 'text-[#4865ff] bg-[#ebf0f8]',
            title: 'MDCN-Stamped Prescriptions',
            desc: 'Legible digital orders tied to clinician folio',
          },
          {
            icon: Lock,
            accent: 'text-[#080331] bg-[#f8f3eb]',
            title: 'Role-Scoped NDPR Access',
            desc: 'Private therapy notes strictly shielded',
          },
          {
            icon: Wallet,
            accent: 'text-[#0f3e17] bg-[#e1f4df]',
            title: '₦0 Beta Software Fee',
            desc: 'Browser counter lookup with zero hardware bloat',
          },
        ]
      : [
          {
            icon: ShieldCheck,
            accent: 'text-[#0f3e17] bg-[#e1f4df]',
            title: 'MDCN & Board Verified',
            desc: 'GP, Psychiatrist, Counsellor & Psychologist care',
          },
          {
            icon: ShieldAlert,
            accent: 'text-[#ff643b] bg-[#ffede8]',
            title: '₦0 Triage-Halt Protection',
            desc: 'Urgent red flags redirect to 112 pre-payment',
          },
          {
            icon: Lock,
            accent: 'text-[#4865ff] bg-[#ebf0f8]',
            title: 'NDPA / NDPR Encrypted',
            desc: 'Consent-gated records & access audit logs',
          },
          {
            icon: CreditCard,
            accent: 'text-[#080331] bg-[#f8f3eb]',
            title: 'Paystack & Flutterwave',
            desc: 'Card, Bank Transfer & Nigerian USSD in NGN',
          },
        ];

  return (
    <section
      aria-label="Clinical Trust and Compliance Anchors"
      className="max-w-6xl mx-auto px-4 md:px-6 w-full"
    >
      <div className="bg-white rounded-[24px] p-4 sm:p-5 border border-[#efeeeb] shadow-[0_10px_28px_rgba(75,68,57,0.07)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="flex items-start gap-3">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${item.accent}`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <strong className="text-xs font-semibold text-[#080331] block">
                  {item.title}
                </strong>
                <span className="text-[11px] text-[#747679] leading-snug block mt-0.5">
                  {item.desc}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
