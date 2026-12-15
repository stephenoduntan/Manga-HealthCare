'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Lock, PhoneCall, Scale, ShieldCheck } from 'lucide-react';
import { resolvePortalHref } from '@manga/portal-core/lib/domains';
import { trackMarketingEvent } from '@manga/portal-core/lib/analytics';

export function ComplianceFooter() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <footer className="border-t border-[#0f3e17]/10 bg-white/95 pt-12 pb-16 px-4 md:px-6 mt-auto">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Mandatory Emergency Medical Disclaimer Box */}
        <div
          role="region"
          aria-label="Emergency Medical Care Disclaimer"
          className="bg-[#ffede8] border-2 border-[#ff643b]/35 rounded-[24px] p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
        >
          <div className="flex items-start gap-4 max-w-3xl">
            <div className="w-11 h-11 rounded-full bg-[#ff643b] text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#ff643b] block">
                Emergency Care Disclaimer (Nigeria)
              </span>
              <h3 className="font-serif text-xl sm:text-2xl text-[#080331] font-normal">
                Manga Healthcare is NOT an emergency medical service.
              </h3>
              <p className="text-xs sm:text-sm text-[#222326]/90 leading-relaxed">
                If you or someone near you experiences chest pain or pressure, difficulty breathing, sudden weakness or slurred speech, uncontrolled bleeding, loss of consciousness or seizures, severe allergic reaction, suicidal crisis, or severe pregnancy pain/bleeding, call <strong>112</strong> or <strong>767</strong> or go to the nearest hospital emergency department immediately.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href="tel:112"
              onClick={() => trackMarketingEvent('cta_click', { action: 'emergency_112', placement: 'footer' })}
              className="bg-[#ff643b] text-white px-5 py-3 rounded-full text-xs font-semibold uppercase tracking-wider hover:brightness-110 transition inline-flex items-center gap-1.5"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Call 112 Now</span>
            </a>
            <a
              href="tel:767"
              onClick={() => trackMarketingEvent('cta_click', { action: 'emergency_767', placement: 'footer' })}
              className="bg-white text-[#080331] border border-[#ff643b]/40 px-4 py-3 rounded-full text-xs font-semibold hover:bg-[#f8f3eb] transition inline-flex items-center gap-1.5"
            >
              <PhoneCall className="w-3.5 h-3.5 text-[#ff643b]" />
              <span>767 (Lagos EMS)</span>
            </a>
          </div>
        </div>

        {/* NDPA/NDPR + MDCN/PCN/MLSCN Regulatory Governance Disclosures */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="bg-[#ebf0f8]/70 border border-[#4865ff]/20 rounded-2xl p-5 flex items-start gap-3">
            <Lock className="w-5 h-5 text-[#4865ff] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <strong className="text-[#080331] block">
                NDPA / NDPR Data Protection &amp; Audit Accountability
              </strong>
              <p className="text-[#5a5c63] leading-relaxed">
                All medical intake profiles, uploaded rash images, consultation notes, and{' '}
                <span className="font-mono">PAT-XXXX</span> partner lookups are encrypted in transit and at rest, gated by explicit patient consent, and permanently recorded in{' '}
                <span className="font-mono">audit_log</span> in compliance with the Nigeria Data Protection Act (NDPA) / NDPR.
              </p>
            </div>
          </div>

          <div className="bg-[#e1f4df]/75 border border-[#b1dbb8] rounded-2xl p-5 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#0f3e17] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <strong className="text-[#080331] block">
                MDCN, CPCN/CASSON, NACP, PCN &amp; MLSCN Governance
              </strong>
              <p className="text-[#0f3e17]/90 leading-relaxed">
                Physicians and psychiatrists hold verified <strong>MDCN</strong> practicing licenses; counsellors and clinical psychologists hold <strong>CPCN/CASSON</strong> or <strong>NACP/NPA</strong> credentials; partner pharmacies and labs operate under <strong>PCN</strong>, <strong>MLSCN</strong>, and State Ministry of Health regulation.
              </p>
            </div>
          </div>
        </div>

        {/* Multi-Subdomain Navigation Columns */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 text-xs text-[#747679]">
          <div className="md:col-span-3 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#0a3922] flex items-center justify-center text-white font-serif text-lg">
                M
              </div>
              <div>
                <span className="font-serif text-lg text-[#080331] block font-normal">
                  MANGA HEALTHCARE
                </span>
                <span className="text-[10px] text-[#0f3e17] font-semibold uppercase">
                  Nigeria Telemedicine
                </span>
              </div>
            </div>
            <p className="leading-relaxed">
              Safety-screened remote consultations, structured SOAP EHR charting, transparent NGN pay-per-visit fees, and consent-verified prescription fulfillment.
            </p>
            <p className="text-[11px] text-[#5a5c63]">
              No guaranteed cure claims. Teleconsultations are escalated to in-person referral whenever clinical examination is required.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <strong className="text-[#080331] uppercase tracking-wider text-[11px] block">
              Ecosystem Portals
            </strong>
            <div className="flex flex-col space-y-2 font-medium">
              <Link href={resolvePortalHref('marketing', '/', undefined, mounted)} className="hover:text-[#0a3922]">
                Patient Website (mangahealthcare.com)
              </Link>
              <Link href={resolvePortalHref('patient', '/auth', undefined, mounted)} className="hover:text-[#0a3922]">
                Patient Portal Sign In
              </Link>
              <Link href={resolvePortalHref('doctor', '/', undefined, mounted)} className="hover:text-[#0a3922]">
                Doctor, Therapist &amp; Locum Portal
              </Link>
              <Link href={resolvePortalHref('partner', '/', undefined, mounted)} className="hover:text-[#0a3922]">
                Pharmacy, Lab &amp; Referral Partner
              </Link>
              <Link href={resolvePortalHref('admin', '/auth', undefined, mounted)} className="hover:text-[#0a3922]">
                Admin &amp; Ops Command
              </Link>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <strong className="text-[#080331] uppercase tracking-wider text-[11px] block">
              Resources &amp; Company
            </strong>
            <div className="flex flex-col space-y-2 font-medium">
              <Link href={resolvePortalHref('marketing', '/about', undefined, mounted)} className="hover:text-[#0a3922]">
                About Us &amp; Leadership
              </Link>
              <Link href={resolvePortalHref('marketing', '/pricing', undefined, mounted)} className="hover:text-[#0a3922]">
                Transparent NGN Pricing
              </Link>
              <Link href={resolvePortalHref('doctor', '/requirements', undefined, mounted)} className="hover:text-[#0a3922]">
                Clinician Requirements &amp; Locum Track
              </Link>
              <Link href={resolvePortalHref('partner', '/onboarding', undefined, mounted)} className="hover:text-[#0a3922]">
                Partner Accreditation Guide
              </Link>
              <Link href={resolvePortalHref('help', '/', undefined, mounted)} className="hover:text-[#0a3922]">
                Help Centre
              </Link>
              <Link href={resolvePortalHref('blog', '/', undefined, mounted)} className="hover:text-[#0a3922]">
                Clinical Journal &amp; Blog
              </Link>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <strong className="text-[#080331] uppercase tracking-wider text-[11px] inline-flex items-center gap-1">
              <Scale className="w-3.5 h-3.5 text-[#0f3e17]" />
              <span>Legal &amp; Compliance Hub</span>
            </strong>
            <div className="flex flex-col space-y-2 font-medium">
              <Link href={resolvePortalHref('legal', '/terms', undefined, mounted)} className="hover:text-[#0a3922]">
                Terms of Service
              </Link>
              <Link href={resolvePortalHref('legal', '/ndpr-privacy', undefined, mounted)} className="hover:text-[#0a3922]">
                NDPA / NDPR Privacy Policy
              </Link>
              <Link href={resolvePortalHref('legal', '/telemedicine-consent', undefined, mounted)} className="hover:text-[#0a3922]">
                Telemedicine Informed Consent
              </Link>
              <Link href={resolvePortalHref('legal', '/emergency-disclaimer', undefined, mounted)} className="hover:text-[#0a3922]">
                Emergency-Use Disclaimer
              </Link>
              <Link href={resolvePortalHref('legal', '/clinician-compliance', undefined, mounted)} className="hover:text-[#0a3922]">
                MDCN Practitioner Compliance
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
