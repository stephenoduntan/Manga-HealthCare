'use client';

import React, { Suspense, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertTriangle, PhoneCall, MapPin, ShieldAlert } from 'lucide-react';
import { RED_FLAG_SYMPTOMS } from '@manga/api-contract';
import { getEmergencyHotlineForState } from '@manga/design-system';
import { usePortalPreferences } from '@manga/portal-core/components/AppProviders';
import { useServiceLocations } from '@manga/portal-core/hooks/use-portal-queries';

const REGIONAL_EMERGENCY_FACILITIES: Record<
  string,
  Array<{ name: string; address: string; phone: string }>
> = {
  Lagos: [
    {
      name: 'Lagos State University Teaching Hospital (LASUTH)',
      address: '1-5 Oba Akinjobi Way, GRA Ikeja, Lagos',
      phone: '+234 1 271 9081',
    },
    {
      name: 'Lagos University Teaching Hospital (LUTH)',
      address: 'Ishaga Road, Idi-Araba, Surulere, Lagos',
      phone: '+234 802 312 9000',
    },
    {
      name: 'FMC Ebute-Metta Emergency Dept',
      address: 'Murtala Muhammed Way, Ebute Metta, Lagos',
      phone: '+234 809 394 6393',
    },
  ],
  'FCT Abuja': [
    {
      name: 'National Hospital Abuja Trauma Centre',
      address: 'Plot 132 Central District, Phase II, Garki, Abuja',
      phone: '+234 9 234 4022',
    },
    {
      name: 'Garki Hospital Abuja',
      address: 'Area 8, Tafawa Balewa Way, Garki, Abuja',
      phone: '+234 9 291 5620',
    },
  ],
  Rivers: [
    {
      name: 'University of Port Harcourt Teaching Hospital (UPTH)',
      address: 'East-West Road, Port Harcourt, Rivers State',
      phone: '+234 84 461 400',
    },
  ],
};

function EmergencyRedirectContent() {
  const searchParams = useSearchParams();
  const { location } = usePortalPreferences();
  const { data: locData } = useServiceLocations(true);
  const hotline = useMemo(() => {
    const base = getEmergencyHotlineForState(location.state);
    const list = Array.isArray(locData?.locations) ? locData.locations : [];
    const matched = list.find(
      (l) => l.state.toLowerCase() === (location.state || 'Lagos').toLowerCase(),
    );
    const genEmerg = locData?.general_emergency?.emergency_number || base.primary;
    const genAmb = locData?.general_emergency?.ambulance_number || base.secondaryNumber;
    return {
      state: matched?.state || base.state,
      primary: matched?.effective_emergency_number || genEmerg,
      secondaryNumber: matched?.effective_ambulance_number || genAmb,
      secondaryLabel: matched?.uses_general_fallback ? 'General Ambulance' : 'State Ambulance',
    };
  }, [location.state, locData]);

  const rawFlags = searchParams.get('flags') || '';
  const flaggedCodes = rawFlags ? rawFlags.split(',').filter(Boolean) : [];

  const nearestFacilities = useMemo(() => {
    return (
      REGIONAL_EMERGENCY_FACILITIES[hotline.state] || [
        ...(REGIONAL_EMERGENCY_FACILITIES.Lagos ?? []),
        ...(REGIONAL_EMERGENCY_FACILITIES['FCT Abuja'] ?? []),
      ]
    );
  }, [hotline.state]);

  return (
    <div className="w-full max-w-3xl mx-auto py-4 space-y-6">
      <div className="bg-[#ffede8] rounded-[32px] p-8 md:p-12 border border-[#ff643b]/35 shadow-[0_16px_36px_rgba(255,100,59,0.14)] space-y-7">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-[#ff643b] text-white flex items-center justify-center shrink-0 shadow-md">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <span className="eyebrow-label text-[#ff643b] bg-white px-3 py-1 rounded-full">
              Emergency Triage Halt • Region: {location.city}, {hotline.state}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
              Please Seek Immediate In-Person Emergency Care
            </h1>
            <p className="text-xs sm:text-sm text-[#080331]/85 mt-2 leading-relaxed">
              Manga Healthcare is a remote telemedicine service and cannot provide acute hospital resuscitation. Online booking has been paused for your safety, and Clinical Ops has been notified.
            </p>
          </div>
        </div>

        {flaggedCodes.length > 0 && (
          <div className="bg-white/85 rounded-lg p-4 border border-[#ff643b]/25 space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#ff643b] block">
              Flagged Red-Flag Symptoms:
            </span>
            <div className="flex flex-wrap gap-2">
              {flaggedCodes.map((code) => {
                const match = RED_FLAG_SYMPTOMS.find((s) => s.code === code);
                return (
                  <span
                    key={code}
                    className="text-xs font-medium bg-[#ffede8] text-[#ff643b] px-3 py-1 rounded-full border border-[#ff643b]/30"
                  >
                    {match ? match.label : code}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Location-Aware Tap-to-Call Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <a
            href={`tel:${hotline.primary}`}
            className="bg-[#ff643b] text-white p-5 rounded-lg flex items-center justify-between shadow-[0_8px_20px_rgba(255,100,59,0.3)] hover:brightness-105 transition"
          >
            <div>
              <span className="text-[10px] uppercase font-semibold text-white/85 block">
                National Emergency Hotline
              </span>
              <span className="text-2xl font-bold font-mono">Call {hotline.primary}</span>
            </div>
            <PhoneCall className="w-7 h-7" />
          </a>

          <a
            href={`tel:${hotline.secondaryNumber}`}
            className="bg-[#0a3922] text-white p-5 rounded-lg flex items-center justify-between hover:bg-[#0f3e17] transition"
          >
            <div>
              <span className="text-[10px] uppercase font-semibold text-[#d2f2e3] block">
                {hotline.state} Dispatch ({hotline.secondaryLabel})
              </span>
              <span className="text-2xl font-bold font-mono">Call {hotline.secondaryNumber}</span>
            </div>
            <PhoneCall className="w-7 h-7 text-[#31ce01]" />
          </a>
        </div>

        {/* Regional Nearest Emergency Facilities */}
        <div className="bg-white rounded-lg p-5 border border-[#efeeeb] space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#080331]">
            <MapPin className="w-4 h-4 text-[#ff643b]" />
            <span>Emergency &amp; Trauma Centers ({hotline.state})</span>
          </div>
          <div className="space-y-2.5 text-xs">
            {nearestFacilities.map((fac) => (
              <div
                key={fac.name}
                className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-neutral-100 last:border-0 last:pb-0"
              >
                <div>
                  <strong className="text-[#080331] block">{fac.name}</strong>
                  <span className="text-[#747679]">{fac.address}</span>
                </div>
                <a
                  href={`tel:${fac.phone.replace(/\s+/g, '')}`}
                  className="font-mono font-bold text-[#4865ff] hover:underline mt-1 sm:mt-0"
                >
                  {fac.phone}
                </a>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-2 flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 text-[#747679]">
            <ShieldAlert className="w-4 h-4 text-[#ff643b]" />
            Persistent emergency dialer remains pinned below.
          </span>
          <Link
            href="/patient/triage"
            className="bg-white text-[#080331] border border-neutral-300 px-4 py-2 rounded-full font-semibold hover:bg-neutral-50"
          >
            ← Re-take Triage
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function EmergencyRedirectPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-[#747679]">
          Loading emergency contacts...
        </div>
      }
    >
      <EmergencyRedirectContent />
    </Suspense>
  );
}
