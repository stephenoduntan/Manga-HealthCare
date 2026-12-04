'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { WarmSkeleton, EmptyStateCard } from '@manga/design-system';
import {
  Search,
  Lock,
  Pill,
  FileText,
  CheckCircle2,
  AlertCircle,
  Download,
} from 'lucide-react';
import { authorizedApiFetch } from '@/lib/api-client';
import { OnboardingTourModal } from '@/components/OnboardingTourModal';
import { usePartnerProfile } from '@/hooks/use-portal-queries';

export default function PartnerLookupDashboard() {
  const { data: partnerProfile, isLoading: loadingProfile } = usePartnerProfile();
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [hasQueried, setHasQueried] = useState(false);
  const [result, setResult] = useState<any | null>(null);
  const [fulfillingRxId, setFulfillingRxId] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState('');
  const [isTourOpen, setIsTourOpen] = useState(false);

  const verificationStatus = (partnerProfile?.verification_status || 'PENDING') as
    | 'PENDING'
    | 'VERIFIED'
    | 'REJECTED';
  const partnerId = partnerProfile?.public_id || 'PRT-PENDING';

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedId = searchQuery.trim().toUpperCase();
    if (!normalizedId) return;

    setIsSearching(true);
    setSearchError('');
    setStatusFeedback('');
    setHasQueried(true);

    const res = await authorizedApiFetch<any>(
      `/api/v1/partners/lookup/${encodeURIComponent(normalizedId)}`,
    );
    setIsSearching(false);

    if (!res.ok || !res.data) {
      setResult(null);
      setSearchError(res.errorMessage || `No verified records found for ${normalizedId}.`);
      return;
    }

    setResult(res.data);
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
    setStatusFeedback(`Prescription ${rxId} marked as DISPENSED and logged under NDPR audit trail.`);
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

      {verificationStatus === 'PENDING' && (
        <div className="bg-[#ffede8] p-5 rounded-3xl border border-[#ff643b]/40 shadow-xs flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <AlertCircle className="w-6 h-6 text-[#ff643b] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-serif text-lg text-[#080331]">
                Partner Accreditation: Verification Pending
              </h2>
              <p className="text-xs text-[#747679] leading-relaxed">
                Your facility details and regulatory license have been submitted to Admin Ops for vetting.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsTourOpen(true)}
            className="text-xs font-semibold text-[#4865ff] hover:underline shrink-0"
          >
            Tour Guide
          </button>
        </div>
      )}

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-6">
        <div>
          <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            Partner Pharmacy &amp; Diagnostic Counter
          </span>
          <h1 className="font-serif text-3xl text-[#080331] font-normal mt-2">
            Prescription &amp; Diagnostic Order Verification
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            Enter the patient&apos;s verified Patient ID (e.g.{' '}
            <code className="font-mono bg-neutral-100 px-1 py-0.5 rounded">PAT-1042</code>)
            presented at your counter.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Enter Patient Public ID (PAT-XXXX)"
              className="w-full text-sm font-mono border border-neutral-200 rounded-xl pl-11 pr-4 py-3 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff] font-bold"
              required
            />
          </div>
          <button
            type="submit"
            disabled={isSearching}
            className="bg-[#0a3922] text-white px-6 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider hover:bg-[#0f3e17] transition shadow-xs disabled:opacity-60"
          >
            {isSearching ? 'Verifying...' : 'Verify & Fetch Orders'}
          </button>
        </form>

        <div className="p-4 bg-[#ebf0f8] rounded-2xl border border-[#4865ff]/20 text-xs text-[#080331] flex items-start gap-3">
          <Lock className="w-4 h-4 text-[#4865ff] shrink-0 mt-0.5" />
          <div>
            <strong>NDPR Statutory Notice:</strong> Every lookup writes an immutable record to{' '}
            <code className="bg-white/80 px-1 py-0.5 rounded font-mono">audit_log</code> and
            restricts view strictly to authorized orders.
          </div>
        </div>

        {statusFeedback && (
          <div className="p-3.5 rounded-2xl bg-[#e1f4df] border border-[#b1dbb8] text-xs font-medium text-[#0f3e17]">
            {statusFeedback}
          </div>
        )}

        {searchError && (
          <div className="p-3.5 rounded-2xl bg-[#ffede8] border border-[#ff643b]/40 text-xs font-medium text-[#c93b18]">
            {searchError}
          </div>
        )}
      </div>

      {isSearching && <WarmSkeleton variant="cards" count={2} />}

      {!isSearching && !hasQueried && (
        <EmptyStateCard
          title="Ready for Patient Verification"
          description="Enter a patient's PAT-XXXX identifier above to retrieve active digital prescriptions and laboratory test requisitions."
        />
      )}

      {!isSearching && hasQueried && !result && (
        <EmptyStateCard
          title="No Matching Patient Record"
          description="Verify that the Patient ID is spelled accurately and that the patient has active NDPR consent."
        />
      )}

      {!isSearching && result && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-[#efeeeb] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-semibold text-[#747679]">
                Verified Patient Record
              </span>
              <h3 className="font-serif text-2xl text-[#080331]">{result.patient_summary?.name}</h3>
              <span className="font-mono text-xs font-bold text-[#080331] bg-[#f8f3eb] px-2.5 py-1 rounded border border-neutral-200 inline-block">
                {result.patient_summary?.public_id} •{' '}
                {(result.patient_summary?.preferred_languages || ['English']).join(', ')}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="p-3 bg-[#ffede8] rounded-2xl border border-[#ff643b]/30 text-xs">
                <span className="font-bold uppercase tracking-wider text-[#ff643b] block">
                  Allergy Notice:
                </span>
                <span className="text-[#080331] font-semibold">
                  {Array.isArray(result.patient_summary?.allergies) &&
                  result.patient_summary.allergies.length > 0
                    ? result.patient_summary.allergies.join(', ')
                    : 'None documented'}
                </span>
              </div>

              <Link
                href={`/partner/patient/${encodeURIComponent(result.patient_summary?.public_id || '')}`}
                className="bg-[#0a3922] text-white px-4 py-2.5 rounded-full text-xs font-semibold hover:bg-[#0f3e17] transition"
              >
                Open Fulfillment View →
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <Pill className="w-5 h-5 text-[#0a3922]" />
                <h4 className="font-serif text-xl text-[#080331]">Electronic Prescriptions</h4>
              </div>
              <span className="text-xs font-mono text-[#0f3e17]">
                {(result.active_prescriptions || []).length} Prescription(s)
              </span>
            </div>

            {(result.active_prescriptions || []).length === 0 ? (
              <p className="text-xs text-[#747679] py-4">
                No prescriptions found for this patient yet.
              </p>
            ) : (
              (result.active_prescriptions || []).map((rx: any) => (
                <div
                  key={rx.prescription_id}
                  className="p-5 rounded-2xl bg-[#f8f3eb]/70 border border-neutral-200/90 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-[#080331] bg-white px-2 py-0.5 rounded border border-neutral-200">
                        {rx.prescription_id}
                      </span>
                      <p className="text-xs text-[#080331] mt-1">
                        Prescriber: <strong>{rx.prescribing_doctor?.name}</strong> (License:{' '}
                        {rx.prescribing_doctor?.mdcn_license})
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-semibold uppercase px-2.5 py-1 rounded-full ${
                        rx.is_fulfilled
                          ? 'bg-neutral-200 text-neutral-700'
                          : 'bg-[#e1f4df] text-[#0f3e17]'
                      }`}
                    >
                      {rx.is_fulfilled ? 'DISPENSED' : 'ACTIVE'}
                    </span>
                  </div>

                  <div className="border border-neutral-200 rounded-xl overflow-hidden bg-white">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#ebf0f8] text-[#080331] font-semibold text-[11px]">
                        <tr>
                          <th className="p-2.5">Medication</th>
                          <th className="p-2.5">Dosage</th>
                          <th className="p-2.5">Frequency</th>
                          <th className="p-2.5">Duration</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200">
                        {(Array.isArray(rx.items) ? rx.items : []).map((item: any, idx: number) => (
                          <tr key={idx}>
                            <td className="p-2.5 font-medium">{item.drug_name || item.name}</td>
                            <td className="p-2.5">{item.dosage}</td>
                            <td className="p-2.5">{item.frequency}</td>
                            <td className="p-2.5">{item.duration}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {rx.download_pdf_url ? (
                      <a
                        href={rx.download_pdf_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-[#4865ff] inline-flex items-center gap-1 hover:underline"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Signed PDF</span>
                      </a>
                    ) : (
                      <span className="text-[11px] text-[#747679]">
                        Issued {rx.date_prescribed ? new Date(rx.date_prescribed).toLocaleDateString() : ''}
                      </span>
                    )}

                    {!rx.is_fulfilled && (
                      <button
                        type="button"
                        onClick={() => handleDispense(rx.prescription_id)}
                        disabled={fulfillingRxId === rx.prescription_id}
                        className="bg-[#0a3922] text-white px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#31ce01]" />
                        <span>
                          {fulfillingRxId === rx.prescription_id ? 'Recording...' : 'Mark as Dispensed'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#4865ff]" />
              <h4 className="font-serif text-xl text-[#080331]">Diagnostic Lab Test Requisitions</h4>
            </div>
            {(result.lab_requests || []).length === 0 ? (
              <p className="text-xs text-[#747679]">No pending lab orders for this patient.</p>
            ) : (
              (result.lab_requests || []).map((lab: any, idx: number) => (
                <div
                  key={`${lab.consultation_id}-${idx}`}
                  className="p-5 rounded-2xl bg-[#ebf0f8]/50 border border-[#4865ff]/20 text-xs space-y-1"
                >
                  <strong className="font-mono text-[#080331] block">
                    Consultation #{String(lab.consultation_id || '').slice(0, 8).toUpperCase()}
                  </strong>
                  <p>
                    <strong>Requested Tests:</strong>{' '}
                    {typeof lab.requests === 'string'
                      ? lab.requests
                      : lab.requests?.tests || JSON.stringify(lab.requests)}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
