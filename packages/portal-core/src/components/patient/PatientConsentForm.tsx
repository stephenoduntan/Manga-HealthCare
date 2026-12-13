'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { authorizedApiFetch, getAuthSession, saveAuthSession } from '@manga/portal-core/lib/api-client';
import { PortalLink } from '@manga/portal-core/components/ecosystem/PortalLink';

export interface PatientConsentFormProps {
  agreeLabel?: string;
  skipLabel?: string;
  showSkip?: boolean;
  isAlreadyConsented?: boolean;
  consentAcceptedAt?: string | null;
  onConsented?: () => void;
  onSkip?: () => void;
}

export function PatientConsentForm({
  agreeLabel = 'I Agree',
  skipLabel = 'Complete Later',
  showSkip = false,
  isAlreadyConsented = false,
  consentAcceptedAt,
  onConsented,
  onSkip,
}: PatientConsentFormProps) {
  const qc = useQueryClient();
  const [telemedicineAccepted, setTelemedicineAccepted] = useState(isAlreadyConsented);
  const [ndprAccepted, setNdprAccepted] = useState(isAlreadyConsented);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const canAgree = telemedicineAccepted && ndprAccepted && !isSubmitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!telemedicineAccepted || !ndprAccepted) {
      setErrorMsg(
        'Please confirm both the NDPR Consent Statement and Telemedicine Consultation Consent before continuing.',
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await authorizedApiFetch('/api/v1/auth/consent', {
        method: 'POST',
        body: JSON.stringify({
          telemedicine_consent: true,
          ndpr_consent: true,
          terms_accepted: true,
        }),
      });

      if (!res.ok) {
        setErrorMsg(
          res.errorMessage ||
            'Unable to save consent right now. Please confirm you are signed in.',
        );
        return;
      }

      const session = getAuthSession();
      if (session?.user) {
        saveAuthSession({
          ...session,
          user: {
            ...session.user,
            telemedicine_consent: true,
            ndpr_consent: true,
          },
        });
      }

      void qc.invalidateQueries({ queryKey: ['patient', 'profile'] });
      void qc.invalidateQueries({ queryKey: ['patient', 'dashboard'] });
      setSuccessMsg('NDPR & Telemedicine consent recorded securely.');
      onConsented?.();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {isAlreadyConsented && (
        <div className="p-3.5 rounded-xl bg-[#e1f4df] border border-[#b1dbb8] text-xs text-[#0f3e17] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#0a3922] shrink-0" />
          <span>
            <strong>Active Consent Verified:</strong>{' '}
            {consentAcceptedAt
              ? `Recorded on ${new Date(consentAcceptedAt).toLocaleString()}.`
              : 'Your NDPR and Telemedicine consents are active.'}
          </span>
        </div>
      )}

      {/* Verbatim NDPR Consent Statement */}
      <div className="p-5 rounded-lg bg-[#f8f3eb]/70 border border-[#efeeeb] space-y-3 text-xs text-[#222326] leading-relaxed">
        <div className="flex items-center gap-2 text-[#080331]">
          <ShieldCheck className="w-4 h-4 text-[#0a3922] shrink-0" />
          <h3 className="font-serif text-lg text-[#080331] font-normal">
            NDPR Consent Statement
          </h3>
        </div>

        <p>
          By providing my personal information and using this service, I voluntarily consent to the
          collection, processing, storage, and use of my personal data in accordance with the Nigeria
          Data Protection Regulation (NDPR) and applicable data protection laws.
        </p>

        <p>
          I understand that my personal data may be collected for the purpose of providing services,
          communicating with me, improving service delivery, meeting legal and regulatory
          obligations, and other purposes as described in the{' '}
          <PortalLink
            portal="legal"
            path="/ndpr-privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#4865ff] font-semibold hover:underline"
          >
            Privacy Policy
          </PortalLink>
          .
        </p>

        <div className="space-y-1.5">
          <p className="font-semibold text-[#080331]">I acknowledge that:</p>
          <ul className="list-disc pl-5 space-y-1 text-[#222326]">
            <li>My personal data will be processed lawfully, fairly, and transparently.</li>
            <li>
              Appropriate measures will be taken to protect my data from unauthorized access, loss,
              misuse, or disclosure.
            </li>
            <li>
              My data will not be shared with third parties except where necessary for service
              delivery, legal compliance, or with my consent.
            </li>
            <li>
              I have the right to access, correct, update, restrict, or request deletion of my
              personal data, subject to applicable legal requirements.
            </li>
            <li>
              I may withdraw my consent at any time by contacting the Data Protection Officer or
              designated contact channel.
            </li>
          </ul>
        </div>

        <p className="font-medium text-[#080331]">
          By selecting &ldquo;I Agree&rdquo; or continuing to use this service, I confirm that I
          have read, understood, and consent to the processing of my personal data as described above.
        </p>
      </div>

      {/* Explicit Consent Checkboxes */}
      <div className="space-y-3 text-xs">
        <label
          className={`p-4 rounded-xl border flex items-start gap-3 cursor-pointer transition ${
            ndprAccepted
              ? 'bg-[#e1f4df]/45 border-[#b1dbb8]'
              : 'bg-white border-neutral-200 hover:border-neutral-300'
          }`}
        >
          <input
            type="checkbox"
            checked={ndprAccepted}
            onChange={(e) => setNdprAccepted(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[#0a3922]"
          />
          <div>
            <strong className="text-[#080331] block">
              NDPR Data Processing Consent
            </strong>
            <span className="text-[#747679]">
              I have read and agree to the NDPR Consent Statement above for encrypted clinical data
              collection and authorized sharing with treating clinicians and partners.
            </span>
          </div>
        </label>

        <label
          className={`p-4 rounded-xl border flex items-start gap-3 cursor-pointer transition ${
            telemedicineAccepted
              ? 'bg-[#e1f4df]/45 border-[#b1dbb8]'
              : 'bg-white border-neutral-200 hover:border-neutral-300'
          }`}
        >
          <input
            type="checkbox"
            checked={telemedicineAccepted}
            onChange={(e) => setTelemedicineAccepted(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[#0a3922]"
          />
          <div>
            <strong className="text-[#080331] block">
              Telemedicine Consultation &amp; Emergency-Use Consent
            </strong>
            <span className="text-[#747679]">
              I consent to remote consultation via Video, Audio, or Chat with an MDCN-licensed
              practitioner and acknowledge that physical examination limitations apply and emergencies
              must be directed to in-person hospital care.
            </span>
          </div>
        </label>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-[#ffede8] border border-[#ff643b]/40 flex items-start gap-2 text-xs text-[#c93b18]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-[#e1f4df] border border-[#b1dbb8] flex items-center gap-2 text-xs text-[#0f3e17]">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-2 text-[11px] text-[#747679]">
          <Lock className="w-3.5 h-3.5 text-[#0a3922]" />
          <span>Logged securely in NDPR audit trail</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {showSkip && onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className="px-5 py-2.5 rounded-full bg-white border border-neutral-300 text-xs font-semibold text-[#080331] hover:bg-[#f8f3eb] transition"
            >
              {skipLabel}
            </button>
          )}
          <button
            type="submit"
            disabled={!canAgree}
            className={`px-7 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider transition ${
              canAgree
                ? 'bg-[#ff643b] text-white hover:brightness-110 shadow-xs'
                : 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
            }`}
          >
            {isSubmitting ? 'Saving Consent...' : agreeLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
