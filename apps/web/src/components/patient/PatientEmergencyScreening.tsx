'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  PhoneCall,
  ShieldAlert,
  X,
} from 'lucide-react';
import { PRD_RED_FLAGS } from '@manga/design-system';
import { RED_FLAG_SYMPTOMS } from '@manga/api-contract';
import { usePortalPreferences } from '@/components/AppProviders';
import { useServiceLocations } from '@/hooks/use-portal-queries';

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
  ],
  'FCT Abuja': [
    {
      name: 'National Hospital Abuja Trauma Centre',
      address: 'Plot 132 Central District, Phase II, Garki, Abuja',
      phone: '+234 9 234 4022',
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

export interface PatientEmergencyScreeningProps {
  onTriagePass: () => void;
  onTriageHalt: (flaggedSymptoms: string[]) => void;
  isSubmitting?: boolean;
}

export function PatientEmergencyScreening({
  onTriagePass,
  onTriageHalt,
  isSubmitting = false,
}: PatientEmergencyScreeningProps) {
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [noneSelected, setNoneSelected] = useState(false);

  const toggleSymptom = (code: string) => {
    if (noneSelected) return;
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  const toggleNoneOfAbove = () => {
    setNoneSelected((prev) => {
      const next = !prev;
      if (next) {
        setSelectedCodes([]);
      }
      return next;
    });
  };

  const canSubmit = (selectedCodes.length > 0 || noneSelected) && !isSubmitting;

  const handleEvaluate = () => {
    if (!canSubmit) return;
    if (selectedCodes.length > 0 && !noneSelected) {
      onTriageHalt(selectedCodes);
    } else if (noneSelected) {
      onTriagePass();
    }
  };

  return (
    <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-[0_8px_16px_rgba(75,68,57,0.08)] border border-[#efeeeb]">
      <div className="mb-6">
        <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#080331] mb-2 tracking-[-0.025em]">
          Pre-Consultation Emergency Screening
        </h2>
        <p className="text-sm text-[#747679] leading-relaxed">
          To ensure patient safety, telemedicine consultations cannot proceed if acute emergency
          signs are present. Select any symptom you are experiencing, or confirm the last option if
          none apply.
        </p>
      </div>

      {/* 8 Red-Flag Checkable Items */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
        {PRD_RED_FLAGS.map((symptom, idx) => {
          const isSelected = selectedCodes.includes(symptom.code);
          return (
            <button
              key={symptom.code}
              type="button"
              disabled={noneSelected}
              aria-disabled={noneSelected}
              onClick={() => toggleSymptom(symptom.code)}
              className={`text-left p-3.5 sm:p-4 rounded-xl flex items-start gap-3 transition-all border ${
                noneSelected
                  ? 'border-[#efeeeb] bg-neutral-100/70 opacity-50 cursor-not-allowed'
                  : isSelected
                  ? 'border-[#ff643b] bg-[#ffede8] cursor-pointer'
                  : 'border-[#efeeeb] bg-white hover:border-neutral-300 cursor-pointer'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 border text-xs font-bold transition-colors ${
                  noneSelected
                    ? 'border-neutral-300 bg-neutral-200 text-transparent'
                    : isSelected
                    ? 'border-[#ff643b] bg-[#ff643b] text-white'
                    : 'border-[#747679] bg-white'
                }`}
              >
                {isSelected && !noneSelected && <span>✓</span>}
              </div>
              <div>
                <div
                  className={`text-sm font-medium ${
                    noneSelected
                      ? 'text-[#747679]'
                      : isSelected
                      ? 'text-[#ff643b]'
                      : 'text-[#080331]'
                  }`}
                >
                  <span className="opacity-60 mr-1.5 text-xs">0{idx + 1}.</span>
                  {symptom.label}
                </div>
                <div className="text-xs text-[#747679] mt-1 leading-normal">
                  {symptom.description}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 9. Final Mutual-Exclusion Option: None of the Above */}
      <div className="mb-8">
        <button
          type="button"
          onClick={toggleNoneOfAbove}
          className={`w-full text-left p-4 rounded-xl flex items-start gap-3 transition-all cursor-pointer border-2 ${
            noneSelected
              ? 'border-[#0a3922] bg-[#e1f4df]/70 shadow-xs'
              : 'border-[#b1dbb8] bg-[#f8f3eb]/40 hover:bg-[#e1f4df]/30'
          }`}
        >
          <div
            className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 border text-xs font-bold transition-colors ${
              noneSelected
                ? 'border-[#0a3922] bg-[#0a3922] text-white'
                : 'border-[#0a3922] bg-white'
            }`}
          >
            {noneSelected && <span>✓</span>}
          </div>
          <div className="flex-1">
            <div className="text-sm font-semibold text-[#0a3922]">
              <span className="opacity-70 mr-1.5 text-xs">09.</span>
              None of the above — I do not have any of these emergency symptoms
            </div>
            <p className="text-xs text-[#0f3e17]/80 mt-1">
              Selecting this option disables all emergency symptom checkboxes above and confirms
              your concern is safe for remote telehealth screening.
            </p>
          </div>
          {noneSelected && <CheckCircle2 className="w-5 h-5 text-[#0a3922] shrink-0 mt-0.5" />}
        </button>
      </div>

      {/* Triage Actions */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-[#efeeeb]">
        <span className="text-xs sm:text-sm text-[#747679]">
          {selectedCodes.length > 0 ? (
            <strong className="text-[#ff643b]">
              {selectedCodes.length} emergency red-flag symptom
              {selectedCodes.length > 1 ? 's' : ''} selected
            </strong>
          ) : noneSelected ? (
            <strong className="text-[#0f3e17]">
              Confirmed: No emergency symptoms present. Safe to continue.
            </strong>
          ) : (
            'Select any applicable symptom above or check option 09 to continue.'
          )}
        </span>

        <button
          type="button"
          disabled={!canSubmit}
          onClick={handleEvaluate}
          className={`px-7 py-3 rounded-full text-sm font-medium text-white transition-colors shadow-[0_8px_20px_rgba(75,68,57,0.1)] disabled:opacity-45 disabled:cursor-not-allowed ${
            selectedCodes.length > 0
              ? 'bg-[#ff643b] hover:bg-[#e0532c]'
              : 'bg-[#0f3e17] hover:bg-[#0a3922]'
          }`}
        >
          {isSubmitting
            ? 'Evaluating Safety...'
            : selectedCodes.length > 0
            ? 'Evaluate Symptoms (Emergency Halt)'
            : 'I Confirm No Red Flags — Proceed'}
        </button>
      </div>
    </div>
  );
}

export interface EmergencyTriageHaltModalProps {
  isOpen: boolean;
  flaggedCodes: string[];
  onClose: () => void;
}

export function EmergencyTriageHaltModal({
  isOpen,
  flaggedCodes,
  onClose,
}: EmergencyTriageHaltModalProps) {
  const { location } = usePortalPreferences();
  const { data: locData } = useServiceLocations(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const resolvedEmergency = useMemo(() => {
    const locationsList = Array.isArray(locData?.locations) ? locData.locations : [];
    const matched = locationsList.find(
      (l) => l.state.toLowerCase() === (location.state || 'Lagos').toLowerCase(),
    );
    const generalEmerg = locData?.general_emergency?.emergency_number || '112';
    const generalAmb = locData?.general_emergency?.ambulance_number || '767';

    return {
      stateName: matched?.state || location.state || 'Nigeria',
      emergencyNumber: matched?.effective_emergency_number || generalEmerg,
      ambulanceNumber: matched?.effective_ambulance_number || generalAmb,
      usesGeneralFallback: matched ? Boolean(matched.uses_general_fallback) : true,
    };
  }, [locData, location.state]);

  const facilities = useMemo(() => {
    return (
      REGIONAL_EMERGENCY_FACILITIES[resolvedEmergency.stateName] || [
        ...(REGIONAL_EMERGENCY_FACILITIES.Lagos || []),
        ...(REGIONAL_EMERGENCY_FACILITIES['FCT Abuja'] || []),
      ]
    );
  }, [resolvedEmergency.stateName]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="emergency-halt-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#080331]/70 backdrop-blur-xs overflow-y-auto"
    >
      <div className="relative w-full max-w-2xl bg-[#ffede8] rounded-[28px] p-6 sm:p-8 border-2 border-[#ff643b]/50 shadow-2xl space-y-6 my-auto">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-full bg-[#ff643b] text-white flex items-center justify-center shrink-0 shadow-md">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 bg-[#ff643b] text-white text-[11px] font-bold tracking-wider uppercase px-3 py-1 rounded-full">
                EMERGENCY TRIAGE HALT
              </span>
              <h2
                id="emergency-halt-modal-title"
                className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal mt-2"
              >
                Immediate In-Person Emergency Care Required
              </h2>
              <p className="text-xs sm:text-sm text-[#080331]/85 mt-1.5 leading-relaxed">
                Active Region: <strong>{location.city}, {resolvedEmergency.stateName}</strong>.
                Telemedicine cannot stabilize acute medical emergencies. Consultation booking has been
                halted and our clinical desk notified.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close emergency halt modal"
            className="w-9 h-9 rounded-full bg-white/80 hover:bg-white text-[#080331] flex items-center justify-center border border-[#ff643b]/25 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {flaggedCodes.length > 0 && (
          <div className="bg-white/90 rounded-2xl p-4 border border-[#ff643b]/25 space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#ff643b] block">
              Flagged Emergency Red-Flag Symptoms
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

        {/* Admin-Configured State / General Emergency & Ambulance Hotlines */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <a
            href={`tel:${resolvedEmergency.emergencyNumber}`}
            className="bg-[#ff643b] text-white p-4 sm:p-5 rounded-2xl flex items-center justify-between shadow-[0_8px_20px_rgba(255,100,59,0.3)] hover:brightness-105 transition"
          >
            <div>
              <span className="text-[10px] uppercase font-semibold text-white/90 block">
                {resolvedEmergency.usesGeneralFallback
                  ? 'General Emergency Line'
                  : `${resolvedEmergency.stateName} Emergency Line`}
              </span>
              <span className="text-xl sm:text-2xl font-bold font-mono">
                Dial {resolvedEmergency.emergencyNumber}
              </span>
            </div>
            <PhoneCall className="w-6 h-6 shrink-0" />
          </a>

          <a
            href={`tel:${resolvedEmergency.ambulanceNumber}`}
            className="bg-[#0a3922] text-white p-4 sm:p-5 rounded-2xl flex items-center justify-between shadow-md hover:brightness-110 transition"
          >
            <div>
              <span className="text-[10px] uppercase font-semibold text-[#cfe7d3] block">
                {resolvedEmergency.usesGeneralFallback
                  ? 'General Ambulance Dispatch'
                  : `${resolvedEmergency.stateName} Ambulance Line`}
              </span>
              <span className="text-xl sm:text-2xl font-bold font-mono">
                Dial {resolvedEmergency.ambulanceNumber}
              </span>
            </div>
            <PhoneCall className="w-6 h-6 text-[#31ce01] shrink-0" />
          </a>
        </div>

        {/* Nearest Emergency Units */}
        <div className="bg-white/90 rounded-2xl p-4 border border-[#ff643b]/20 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#080331] uppercase tracking-wider">
            <MapPin className="w-4 h-4 text-[#ff643b]" />
            <span>Proceed to Nearest Emergency Unit ({resolvedEmergency.stateName})</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {facilities.map((fac) => (
              <div
                key={fac.name}
                className="p-3 rounded-xl bg-[#f8f3eb]/60 border border-[#efeeeb] flex flex-col justify-between gap-2 text-xs"
              >
                <div>
                  <strong className="text-[#080331] block">{fac.name}</strong>
                  <span className="text-[#747679] text-[11px]">{fac.address}</span>
                </div>
                <a
                  href={`tel:${fac.phone.replace(/\s+/g, '')}`}
                  className="text-[#0a3922] font-mono font-semibold hover:underline"
                >
                  {fac.phone}
                </a>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#ff643b]/20">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full bg-white text-[#080331] border border-neutral-300 text-xs font-semibold hover:bg-neutral-50 transition"
          >
            Review Screening Selection
          </button>

          <Link
            href="/patient/home"
            className="px-5 py-2.5 rounded-full bg-[#080331] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Return to Patient Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
