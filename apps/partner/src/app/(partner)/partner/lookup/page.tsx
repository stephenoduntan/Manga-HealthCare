'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { WarmSkeleton, EmptyStateCard } from '@manga/design-system';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  Pill,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { authorizedApiFetch, getAuthSession, saveAuthSession } from '@manga/portal-core/lib/api-client';
import { OnboardingTourModal } from '@manga/portal-core/components/OnboardingTourModal';
import { PartnerPatientRecordView } from '@manga/portal-core/components/partner/PartnerPatientRecordView';
import { usePartnerFulfillments, usePartnerProfile } from '@manga/portal-core/hooks/use-portal-queries';

export default function PartnerLookupDashboard() {
  const router = useRouter();
  const { data: partnerProfile, isLoading: loadingProfile } = usePartnerProfile();
  const {
    data: fulfillments = [],
    isLoading: loadingFulfillments,
    refetch: refetchFulfillments,
  } = usePartnerFulfillments(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [result, setResult] = useState<any | null>(null);
  const [isLookupModalOpen, setIsLookupModalOpen] = useState(false);
  const [fulfillingRxId, setFulfillingRxId] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState('');
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [showIncompleteModal, setShowIncompleteModal] = useState(false);
  const [incompleteDismissed, setIncompleteDismissed] = useState(false);

  const verificationStatus = (partnerProfile?.verification_status || 'PENDING') as
    | 'PENDING'
    | 'VERIFIED'
    | 'REJECTED';
  const partnerId = partnerProfile?.public_id || 'PRT-PENDING';
  const isProfileComplete = Boolean(
    partnerProfile?.profile_completed ?? partnerProfile?.partner_profile?.profile_completed,
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const session = getAuthSession();
    if (params.get('tour') === '1' || session?.user?.onboarding_tour_completed === false) {
      setIsTourOpen(true);
    }
  }, []);

  useEffect(() => {
    if (!partnerProfile) return;
    const session = getAuthSession();
    if (session?.access_token && session?.user) {
      const mergedUser = {
        ...session.user,
        verification_status:
          partnerProfile.verification_status || session.user.verification_status,
        partner_profile: partnerProfile.partner_profile || session.user.partner_profile,
      };
      if (
        JSON.stringify(mergedUser.partner_profile) !==
          JSON.stringify(session.user.partner_profile) ||
        mergedUser.verification_status !== session.user.verification_status
      ) {
        saveAuthSession({ access_token: session.access_token, user: mergedUser });
      }
    }

    if (!isProfileComplete && !incompleteDismissed) {
      setShowIncompleteModal(true);
    } else if (isProfileComplete) {
      setShowIncompleteModal(false);
    }
  }, [partnerProfile, isProfileComplete, incompleteDismissed]);

  useEffect(() => {
    if (!isLookupModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsLookupModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isLookupModalOpen]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verificationStatus !== 'VERIFIED') {
      setSearchError(
        'Your partner facility account must be verified by Admin Ops before looking up patient records or fetching orders.',
      );
      return;
    }
    const normalizedId = searchQuery.trim().toUpperCase();
    if (!normalizedId) return;

    setIsSearching(true);
    setSearchError('');
    setStatusFeedback('');

    const res = await authorizedApiFetch<any>(
      `/api/v1/partners/lookup/${encodeURIComponent(normalizedId)}`,
    );
    setIsSearching(false);

    if (!res.ok || !res.data) {
      setResult(null);
      setIsLookupModalOpen(false);
      setSearchError(res.errorMessage || `No verified records found for ${normalizedId}.`);
      return;
    }

    setResult(res.data);
    setIsLookupModalOpen(true);
  };

  const handleDispense = async (rxId: string) => {
    if (!result) return;
    setFulfillingRxId(rxId);
    setStatusFeedback('');
    setSearchError('');

    const res = await authorizedApiFetch(
      `/api/v1/partners/prescriptions/${encodeURIComponent(rxId)}/fulfill`,
      { method: 'PATCH' },
    );
    setFulfillingRxId(null);

    if (!res.ok) {
      setSearchError(res.errorMessage || 'Failed to mark prescription as dispensed.');
      return;
    }

    setResult((prev: any) => {
      if (!prev) return prev;
      return {
        ...prev,
        active_prescriptions: (prev.active_prescriptions || []).map((rx: any) =>
          rx.prescription_id === rxId
            ? { ...rx, is_fulfilled: true, fulfilled_at: new Date().toISOString() }
            : rx,
        ),
      };
    });
    setStatusFeedback(
      `Prescription ${rxId} marked as DISPENSED and logged under NDPR audit trail.`,
    );
    void refetchFulfillments();
  };

  if (loadingProfile) {
    return <WarmSkeleton variant="cards" count={2} />;
  }

  return (
    <div className="space-y-6 pb-8">
      <OnboardingTourModal
        role="PARTNER"
        publicId={partnerId}
        verificationStatus={verificationStatus}
        isOpen={isTourOpen}
        onClose={() => setIsTourOpen(false)}
      />

      {/* Incomplete Partner Onboarding Modal */}
      {!isTourOpen && partnerProfile && !isProfileComplete && showIncompleteModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="partner-incomplete-title"
        >
          <div className="w-full max-w-md rounded-lg bg-white dark:bg-[#141a29] border border-[#efeeeb] dark:border-[#2a3347] shadow-2xl p-6 sm:p-7 space-y-5 relative">
            <button
              type="button"
              onClick={() => {
                setIncompleteDismissed(true);
                setShowIncompleteModal(false);
              }}
              aria-label="Close onboarding prompt"
              className="absolute top-4 right-4 p-1.5 rounded-full text-[#747679] hover:bg-[#f8f3eb]"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-11 h-11 rounded-lg bg-[#ffede8] text-[#ff643b] flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>

            <div className="space-y-2">
              <h2
                id="partner-incomplete-title"
                className="font-serif text-2xl text-[#080331] dark:text-white font-normal"
              >
                Complete Facility Onboarding
              </h2>
              <p className="text-xs sm:text-sm text-[#747679] dark:text-slate-300 leading-relaxed">
                Complete your facility details, PCN/MLSCN regulatory license upload, operating schedule, and NDPR consent to submit for Admin accreditation.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => router.push('/partner/onboarding')}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#ff643b] text-white text-xs font-semibold hover:brightness-110 transition"
              >
                <span>Complete Onboarding</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIncompleteDismissed(true);
                  setShowIncompleteModal(false);
                }}
                className="px-5 py-2.5 rounded-full border border-neutral-200 text-xs font-semibold text-[#f7f7f7] hover:bg-[#f8f3eb] transition"
              >
                Complete Later
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pending / Incomplete Accreditation Notice */}
      {verificationStatus !== 'VERIFIED' && (
        <div className="bg-[#ffede8] p-5 rounded-xl border border-[#ff643b]/40 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <AlertCircle className="w-6 h-6 text-[#ff643b] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-serif text-lg text-[#080331]">
                {verificationStatus === 'REJECTED'
                  ? 'Partner Accreditation: Action Required'
                  : isProfileComplete
                  ? 'Partner Accreditation: Verification Pending'
                  : 'Complete Facility Registration for Accreditation'}
              </h2>
              <p className="text-xs text-[#747679] leading-relaxed">
                {verificationStatus === 'REJECTED'
                  ? partnerProfile?.partner_profile?.rejection_reason ||
                    'Admin Ops requested clarification on your submitted regulatory documents.'
                  : isProfileComplete
                  ? 'Your facility details and regulatory license have been submitted to Admin Ops for vetting.'
                  : 'Finish submitting your facility credentials and NDPR consent to unlock full verified status.'}
              </p>
            </div>
          </div>

          {!isProfileComplete || verificationStatus === 'REJECTED' ? (
            <Link
              href="/partner/onboarding"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0a3922] text-white text-xs font-semibold hover:bg-[#0f5132] transition shrink-0"
            >
              <span>Complete Registration</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <Link
              href="/partner/profile"
              className="text-xs font-semibold text-[#0a3922] hover:underline shrink-0"
            >
              View Facility Profile &rarr;
            </Link>
          )}
        </div>
      )}

      {/* 1. Prescription & Diagnostic Order Verification */}
      <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-6">
        <div>
          {/* <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            Partner Pharmacy &amp; Diagnostic Counter
          </span> */}
          <h1 className="font-serif text-3xl text-[#080331] font-normal mt-2">
            Prescription &amp; Diagnostic Order Verification
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            Enter the patient&apos;s verified Patient ID (e.g.{' '}
            <code className="font-mono bg-neutral-100 px-1 py-0.5 rounded">PAT-1042</code>)
            presented at your counter. Verified records and active orders open in a secure popup view.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              disabled={verificationStatus !== 'VERIFIED'}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                verificationStatus === 'VERIFIED'
                  ? 'Enter Patient Public ID (PAT-XXXX)'
                  : 'Patient lookup locked until Account verification is complete'
              }
              className="w-full text-sm font-mono border border-neutral-200 rounded-xl pl-11 pr-4 py-3 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff] font-bold disabled:bg-neutral-100 disabled:text-[#747679] disabled:cursor-not-allowed"
              required
            />
          </div>
          <button
            type="submit"
            disabled={isSearching || verificationStatus !== 'VERIFIED'}
            className="bg-[#ff643b] text-white px-6 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider hover:brightness-110 transition shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSearching
              ? 'Verifying...'
              : verificationStatus !== 'VERIFIED'
              ? 'Verification Required'
              : 'Verify & Fetch Orders'}
          </button>
        </form>

        {/* {verificationStatus !== 'VERIFIED' && (
          <div className="p-3.5 rounded-xl bg-[#ffede8] border border-[#ff643b]/40 text-xs text-[#c93b18] flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" />
            <span>
              Patient Verification &amp; Order Fetch is locked until Admin Ops verifies your partner facility credentials.
            </span>
          </div>
        )} */}

        {/* <div className="p-4 bg-[#ebf0f8] rounded-lg border border-[#4865ff]/20 text-xs text-[#080331] flex items-start gap-3">
          <Lock className="w-4 h-4 text-[#4865ff] shrink-0 mt-0.5" />
          <div>
            <strong>NDPR Statutory Notice:</strong> Every lookup writes an immutable record to{' '}
            <code className="bg-white/80 px-1 py-0.5 rounded font-mono">audit_log</code> and
            restricts view strictly to authorized orders.
          </div>
        </div> */}

        {statusFeedback && (
          <div className="p-3.5 rounded-lg bg-[#e1f4df] border border-[#b1dbb8] text-xs font-medium text-[#0f3e17]">
            {statusFeedback}
          </div>
        )}

        {searchError && (
          <div className="p-3.5 rounded-lg bg-[#ffede8] border border-[#ff643b]/40 text-xs font-medium text-[#c93b18]">
            {searchError}
          </div>
        )}

        {result && !isLookupModalOpen && (
          <div className="p-4 rounded-lg bg-[#f8f3eb]/70 border border-[#efeeeb] flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              <strong className="text-[#080331]">
                Last verified: {result.patient_summary?.name} ({result.patient_summary?.public_id})
              </strong>
              <span className="text-[#747679] block">
                {(result.active_prescriptions || []).length} prescription(s) •{' '}
                {(result.lab_requests || []).length} lab request(s)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsLookupModalOpen(true)}
              className="px-4 py-2 rounded-full bg-[#080331]/15 text-[#080331] border border-[#080331]/30 text-xs font-semibold hover:bg-[#1a1452] hover:text-white transition"
            >
              Reopen Patient Verification Modal
            </button>
          </div>
        )}
      </div>

      {/* 2. Prescription Fulfillment History */}
      <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-100">
          <div className="flex items-center gap-2.5">
            {/* <div className="w-9 h-9 rounded-full bg-[#e1f4df] text-[#0a3922] flex items-center justify-center">
              <ClipboardCheck className="w-4 h-4" />
            </div> */}
            <div>
              <h2 className="font-serif text-2xl text-[#080331] font-normal">
                Prescription Fulfillment History
              </h2>
              <p className="text-xs text-[#747679]">
                Live audit trail of electronic prescriptions dispensed by your facility.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void refetchFulfillments()}
            className="px-4 py-2 rounded-full border border-neutral-200 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#f8f3eb] transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingFulfillments ? 'animate-spin' : ''}`} />
            {/* <span>Refresh</span> */}
          </button>
        </div>

        {loadingFulfillments ? (
          <WarmSkeleton variant="table" count={3} />
        ) : fulfillments.length === 0 ? (
          <EmptyStateCard
            icon={<Pill className="w-6 h-6" />}
            title="No fulfilled prescriptions recorded yet"
            description="When you verify a Patient ID above and mark an electronic prescription as dispensed, it will appear in your fulfillment ledger here."
          />
        ) : (
          <div className="overflow-x-auto border border-neutral-200 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f8f3eb] text-[#080331] font-semibold text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="p-3.5">Prescription Ref</th>
                  <th className="p-3.5">Patient</th>
                  <th className="p-3.5">Medications Dispensed</th>
                  <th className="p-3.5">Prescriber</th>
                  <th className="p-3.5">Fulfilled At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {fulfillments.map((entry: any) => {
                  const medList = Array.isArray(entry.items)
                    ? entry.items
                        .map((m: any) => m.drug_name || m.name)
                        .filter(Boolean)
                        .join(', ')
                    : '';
                  return (
                    <tr key={entry.prescription_id} className="hover:bg-[#f8f3eb]/40">
                      <td className="p-3.5 font-mono font-bold text-[#080331]">
                        {String(entry.prescription_id).slice(0, 12)}
                      </td>
                      <td className="p-3.5">
                        <strong className="text-[#080331] block">{entry.patient_name}</strong>
                        <span className="font-mono text-[11px] text-[#747679]">
                          {entry.patient_public_id}
                        </span>
                      </td>
                      <td className="p-3.5 text-[#5a5c63]">
                        {medList || 'Verified Prescription Items'}
                      </td>
                      <td className="p-3.5 text-[#5a5c63]">
                        {entry.prescribing_doctor_name} ({entry.prescribing_doctor_id})
                      </td>
                      <td className="p-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#e1f4df] text-[#0f3e17] font-semibold text-[11px]">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>
                            {entry.fulfilled_at
                              ? new Date(entry.fulfilled_at).toLocaleString()
                              : 'Dispensed'}
                          </span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Patient Verification & Orders Modal */}
      {isLookupModalOpen && result && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="verified-patient-modal-title"
        >
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-xl bg-[#f8f3eb] border border-[#efeeeb] shadow-2xl p-6 sm:p-8 space-y-6 relative">
            <div className="flex items-start justify-between gap-4 pb-4">
              <div>
                {/* <span className="text-[10px] uppercase font-bold tracking-wider text-[#0f3e17] bg-[#e1f4df] px-2.5 py-1 rounded-full border border-[#b1dbb8]">
                  Verified Patient Record
                </span> */}
                <h2
                  id="verified-patient-modal-title"
                  className="font-serif text-2xl sm:text-3xl text-[#080331] mt-2"
                >
                  {result.patient_summary?.name}
                </h2>
                <span className="font-mono text-xs font-bold text-[#080331] bg-white px-2.5 py-1 rounded border border-neutral-200 inline-block mt-1">
                  {result.patient_summary?.public_id} 
                  {/* •{' '}
                  {(result.patient_summary?.preferred_languages || ['English']).join(', ')} */}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsLookupModalOpen(false)}
                aria-label="Close patient verification modal"
                className="p-2 rounded-full bg-white border border-neutral-200 text-[#080331] hover:bg-neutral-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {statusFeedback && (
              <div className="p-3.5 rounded-lg bg-[#e1f4df] border border-[#b1dbb8] text-xs font-medium text-[#0f3e17]">
                {statusFeedback}
              </div>
            )}

            {searchError && (
              <div className="p-3.5 rounded-lg bg-[#ffede8] border border-[#ff643b]/40 text-xs font-medium text-[#c93b18]">
                {searchError}
              </div>
            )}


            <PartnerPatientRecordView
              result={result}
              onFulfillPrescription={handleDispense}
              fulfillingRxId={fulfillingRxId}
              onResultUploaded={(consultationId, uploadedEntry) => {
                setResult((prev: any) => {
                  if (!prev) return prev;
                  return {
                    ...prev,
                    lab_requests: (prev.lab_requests || []).map((lab: any) =>
                      lab.consultation_id === consultationId
                        ? {
                            ...lab,
                            uploaded_results: [
                              ...(Array.isArray(lab.uploaded_results) ? lab.uploaded_results : []),
                              uploadedEntry,
                            ],
                          }
                        : lab,
                    ),
                  };
                });
              }}
            />

            <div className="flex justify-between pt-1">
              <button
                type="button"
                onClick={() => setIsLookupModalOpen(false)}
                className="px-6 py-2.5 rounded-full bg-[#080331]/15 text-[#080331] border border-[#080331]/30 text-xs font-semibold hover:bg-[#1a1452] hover:text-white transition"
              >
                Close
              </button>

              <Link
                href={`/partner/patient/${encodeURIComponent(result.patient_summary?.public_id || '')}`}
                className="bg-[#ff643b] text-white px-4 py-2 rounded-full text-xs font-semibold hover:brightness-110 transition"
              >
                Open Full Fulfillment View &rarr;
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
