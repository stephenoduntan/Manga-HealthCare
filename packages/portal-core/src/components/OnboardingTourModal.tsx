'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  ShieldCheck,
  Clock,
  Sparkles,
  ArrowRight,
  X,
} from 'lucide-react';
import { authorizedApiFetch, getAuthSession, saveAuthSession } from '@manga/portal-core/lib/api-client';

export interface OnboardingTourModalProps {
  role: 'PATIENT' | 'DOCTOR' | 'PARTNER';
  publicId?: string;
  verificationStatus?: 'PENDING' | 'VERIFIED' | 'REJECTED';
  isOpen: boolean;
  onClose: () => void;
}

interface TourStep {
  title: string;
  description: string;
  highlight: string;
}

const TOUR_STEPS: Record<'PATIENT' | 'DOCTOR' | 'PARTNER', TourStep[]> = {
  PATIENT: [
    {
      title: 'Welcome to Your Patient Care Hub',
      description:
        'Your permanent Patient ID links your consultations, e-prescriptions, and partner pharmacy pickups under NDPR protection.',
      highlight: 'Start by completing your allergies & baseline intake in Profile whenever ready.',
    },
    {
      title: 'Mandatory 8-Symptom Safety Triage',
      description:
        'Before joining the Talk to Doctor Now lobby or booking a scheduled session, our 60-second safety screen checks for acute emergency red flags.',
      highlight: 'If you ever experience chest pain, severe bleeding, or breathing distress, call 112 / 767 immediately.',
    },
    {
      title: 'Instant Consultations & Signed PDF Prescriptions',
      description:
        'Pay securely via Paystack, consult over encrypted video/chat, and download digitally signed prescriptions in Medical Records.',
      highlight: 'Optional 14-day Follow-Up continuity sessions are billed at ₦5,000 (Medical) and ₦7,500 (Therapy).',
    },
  ],
  DOCTOR: [
    {
      title: 'Profile Sent for Admin MDCN Vetting',
      description:
        'Your MDCN license, medical qualifications, and shift schedule have been submitted to our Clinical Compliance team.',
      highlight: 'While your status is PENDING, you can tour your workspace; live patient queue claiming unlocks once verified.',
    },
    {
      title: 'Claiming Cleared Patients & SOAP EHR',
      description:
        'Verified clinicians toggle Online status to claim triage-cleared patients from the instant queue and document structured SOAP notes.',
      highlight: 'E-Prescriptions are signed with your MDCN folio and delivered as encrypted PDFs.',
    },
    {
      title: 'Transparent Biweekly Provider Ledger',
      description:
        'Track completed consultations, automatic session start/end timestamps, and your 80% provider share in real time.',
      highlight: 'Settlements run automatically on the 1st and 15th of each month.',
    },
  ],
  PARTNER: [
    {
      title: 'Facility Application Queued for Verification',
      description:
        'Your facility details, regulatory license document, and operating hours have been sent to Admin Ops for accreditation.',
      highlight: 'You will receive an email confirmation from Manga Healthcare as soon as verification completes.',
    },
    {
      title: 'NDPR-Audited Patient Prescription Lookup',
      description:
        'Enter any consenting Patient ID (PAT-XXXX) to pull authorized active e-prescriptions and diagnostic lab requests.',
      highlight: 'Private consultation and therapy notes always remain redacted.',
    },
    {
      title: 'One-Click Dispense Locking',
      description:
        'Mark fulfilled prescriptions as DISPENSED to lock duplicate redemptions and log your fulfillment timestamp.',
      highlight: 'Every lookup and fulfillment is cryptographically recorded in the NDPR audit trail.',
    },
  ],
};

export function OnboardingTourModal({
  role,
  publicId,
  verificationStatus,
  isOpen,
  onClose,
}: OnboardingTourModalProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [isCompleting, setIsCompleting] = useState(false);

  if (!isOpen) return null;

  const steps = TOUR_STEPS[role];
  const current = steps[stepIdx]!;
  const isLast = stepIdx === steps.length - 1;

  const finishTour = async () => {
    setIsCompleting(true);
    await authorizedApiFetch('/api/v1/auth/onboarding-tour/complete', {
      method: 'POST',
    });
    const session = getAuthSession();
    if (session?.user) {
      saveAuthSession({
        ...session,
        user: { ...session.user, onboarding_tour_completed: true },
      });
    }
    setIsCompleting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-lg w-full p-6 sm:p-8 border border-[#efeeeb] shadow-2xl space-y-6 relative">
        <button
          type="button"
          onClick={finishTour}
          aria-label="Close onboarding guide"
          className="absolute top-5 right-5 text-[#747679] hover:text-[#080331] p-1"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {/* <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider bg-[#e1f4df] text-[#0f3e17] px-3 py-1 rounded-full border border-[#b1dbb8]">
            <Sparkles className="w-3.5 h-3.5 text-[#31ce01]" />
            <span>Onboarding Tour ({stepIdx + 1}/{steps.length})</span>
          </span> */}

          {publicId && (
            <span className="font-mono text-[11px] font-bold bg-[#f8f3eb] text-[#080331] px-2.5 py-1 rounded-full border border-neutral-200">
              ID: {publicId}
            </span>
          )}

          {(role === 'DOCTOR' || role === 'PARTNER') && verificationStatus === 'PENDING' && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-[#ffede8] text-[#ff643b] px-3 py-1 rounded-full border border-[#ff643b]/30">
              <Clock className="w-3 h-3" /> Verification Pending
            </span>
          )}
        </div>

        <div className="space-y-3">
          <h2 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal">
            {current.title}
          </h2>
          <p className="text-sm text-[#222326] leading-relaxed">{current.description}</p>
          <div className="p-4 rounded-2xl bg-[#f8f3eb] border border-neutral-200 text-xs text-[#0f3e17] flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#0a3922] shrink-0 mt-0.5" />
            <span>{current.highlight}</span>
          </div>
        </div>

        {/* Step dots */}
        <div className="flex items-center gap-1.5">
          {steps.map((_, idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-all ${
                idx === stepIdx ? 'w-8 bg-[#0a3922]' : 'w-2 bg-neutral-200'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            disabled={isCompleting}
            onClick={finishTour}
            className="text-xs font-semibold text-[#747679] hover:text-[#080331]"
          >
            Skip Tour
          </button>

          <div className="flex items-center gap-2">
            {stepIdx > 0 && (
              <button
                type="button"
                onClick={() => setStepIdx((s) => s - 1)}
                className="px-4 py-2.5 rounded-full border border-neutral-200 text-xs font-semibold text-[#080331]"
              >
                Back
              </button>
            )}
            {isLast ? (
              <button
                type="button"
                disabled={isCompleting}
                onClick={finishTour}
                className="bg-[#0a3922] text-white px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#0f3e17] transition inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#31ce01]" />
                <span>{isCompleting ? 'Saving...' : 'Enter Dashboard'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStepIdx((s) => s + 1)}
                className="bg-[#ff643b] text-white px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:brightness-105 transition inline-flex items-center gap-1.5"
              >
                <span>Next</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
