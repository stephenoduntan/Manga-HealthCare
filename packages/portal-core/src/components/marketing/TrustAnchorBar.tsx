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
            title: 'Beta Software Fee',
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
            title: 'Triage-Halt Protection',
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
            title: 'Paystack Integrated',
            desc: 'Card, Bank Transfer & Nigerian USSD in NGN',
          },
        ];

  const renderItem = (item: (typeof items)[number], keyPrefix: string) => {
    const Icon = item.icon;
    return (
      <div key={`${keyPrefix}-${item.title}`} className="flex items-center gap-3 shrink-0">
        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center shrink-0 text-[#222326]/85 bg-[#222326]/5">
          <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
        </div>
        <div className="min-w-0 w-max">
          <strong className="text-xs font-semibold text-[#222326] block whitespace-nowrap">
            {item.title}
          </strong>
        </div>
      </div>
    );
  };

  return (
    <section
      aria-label="Clinical Trust and Compliance Anchors"
      className="max-w-6xl mx-auto px-0 lg:px-6 w-full"
    >
      <style>{`
        @keyframes manga-trust-marquee {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
        .manga-trust-marquee-track {
          animation: manga-trust-marquee 24s linear infinite;
        }
        .manga-trust-marquee-viewport:hover .manga-trust-marquee-track,
        .manga-trust-marquee-viewport:active .manga-trust-marquee-track {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .manga-trust-marquee-viewport {
            overflow-x: auto;
          }
          .manga-trust-marquee-track {
            animation: none;
          }
        }
      `}</style>

      {/* Mobile / Small Screen Auto-Scrolling Horizontal Marquee */}
      <div
        className="lg:hidden manga-trust-marquee-viewport relative overflow-hidden py-4"
        style={{
          maskImage:
            'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
          WebkitMaskImage:
            'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
        }}
      >
        <div className="manga-trust-marquee-track flex w-max items-center will-change-transform">
          <div className="flex items-center gap-7 pr-7">
            {items.map((item) => renderItem(item, 'primary'))}
          </div>
          <div aria-hidden="true" className="flex items-center gap-7 pr-7">
            {items.map((item) => renderItem(item, 'clone'))}
          </div>
        </div>
      </div>

      {/* Desktop Static Centered Row */}
      <div className="hidden lg:flex p-4 sm:p-5 flex-row gap-8 overflow-hidden justify-center items-center">
        {items.map((item) => renderItem(item, 'desktop'))}
      </div>
    </section>
  );
}
