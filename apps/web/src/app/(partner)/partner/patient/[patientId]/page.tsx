'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { WarmSkeleton, EmptyStateCard } from '@manga/design-system';
import {
  ArrowLeft,
  ShieldCheck,
  Pill,
  FileText,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { authorizedApiFetch } from '@/lib/api-client';
import { usePartnerProfile } from '@/hooks/use-portal-queries';

export default function PartnerPatientOrdersView() {
  const params = useParams();
  const queryClient = useQueryClient();
  const patientId = decodeURIComponent((params?.patientId as string) || '').toUpperCase();

  const { data: partnerProfile } = usePartnerProfile();
  const { data, isLoading, error } = useQuery({
    queryKey: ['partner', 'lookup', patientId],
    enabled: Boolean(patientId),
    queryFn: async () => {
      const res = await authorizedApiFetch<any>(
        `/api/v1/partners/lookup/${encodeURIComponent(patientId)}`,
      );
      if (!res.ok || !res.data) {
        throw new Error(res.errorMessage || `Patient ${patientId} could not be verified.`);
      }
      return res.data;
    },
  });

  const [dispensingId, setDispensingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const handleFulfill = async (rxId: string) => {
    setDispensingId(rxId);
    setFeedback(null);
    const res = await authorizedApiFetch(
      `/api/v1/partners/prescriptions/${encodeURIComponent(rxId)}/fulfill`,
      { method: 'PATCH' },
    );
    setDispensingId(null);

    if (!res.ok) {
      setFeedback({
        type: 'error',
        message: res.errorMessage || 'Failed to record dispensing completion.',
      });
      return;
    }

    setFeedback({
      type: 'success',
      message: `Prescription ${rxId} marked as DISPENSED in immutable NDPR audit log.`,
    });
    void queryClient.invalidateQueries({ queryKey: ['partner', 'lookup', patientId] });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <WarmSkeleton variant="cards" count={2} />
        <WarmSkeleton variant="lines" count={4} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <EmptyStateCard
        title="Patient Fulfillment View Unavailable"
        description={(error as Error)?.message || 'Verify the patient ID from the lookup screen.'}
        actionLabel="Return to Counter Lookup"
        actionHref="/partner/lookup"
      />
    );
  }

  const summary = data.patient_summary || {};
  const prescriptions = Array.isArray(data.active_prescriptions) ? data.active_prescriptions : [];
  const labRequests = Array.isArray(data.lab_requests) ? data.lab_requests : [];

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/partner/lookup"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#080331] hover:text-[#4865ff]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Partner Lookup</span>
        </Link>

        <div className="flex items-center gap-1.5 text-[11px] bg-[#e1f4df] text-[#0f3e17] px-3 py-1 rounded-full border border-[#b1dbb8]">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>NDPR Audited Fulfillment</span>
        </div>
      </div>

      {/* Patient Verification Header */}
      <div className="bg-white rounded-3xl p-6 border border-[#efeeeb] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#747679] block">
            Verified Patient Record
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#080331] mt-0.5">
            {summary.name} <span className="text-[#4865ff] font-mono text-lg">({summary.public_id})</span>
          </h1>
          <p className="text-xs text-[#747679] mt-1">
            Allergies:{' '}
            <strong className="text-[#ff643b]">
              {Array.isArray(summary.allergies) && summary.allergies.length > 0
                ? summary.allergies.join(', ')
                : 'None documented'}
            </strong>
          </p>
        </div>
        {partnerProfile && (
          <div className="text-right text-xs">
            <strong className="text-[#080331] block">{partnerProfile.facility_name}</strong>
            <span className="font-mono text-[#747679]">{partnerProfile.public_id}</span>
          </div>
        )}
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-[#e1f4df] border-[#b1dbb8] text-[#0f3e17]'
              : 'bg-[#ffede8] border-[#ff643b]/40 text-[#c93b18]'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span className="font-medium">{feedback.message}</span>
        </div>
      )}

      {/* Active Prescriptions */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-5">
        <div className="flex items-center gap-2 border-b border-neutral-100 pb-3">
          <Pill className="w-4 h-4 text-[#0a3922]" />
          <h2 className="font-serif text-xl text-[#080331]">
            Electronic Prescriptions ({prescriptions.length})
          </h2>
        </div>

        {prescriptions.length === 0 ? (
          <p className="text-xs text-[#747679]">No electronic prescriptions found for this patient.</p>
        ) : (
          prescriptions.map((rx: any) => (
            <div
              key={rx.prescription_id}
              className="p-5 rounded-2xl bg-[#f8f3eb]/70 border border-[#efeeeb] space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-[#080331] bg-white px-2.5 py-1 rounded border border-[#efeeeb]">
                    {rx.prescription_id}
                  </span>
                  <p className="text-xs text-[#080331] mt-1.5">
                    Prescriber: <strong>{rx.prescribing_doctor?.name}</strong> (MDCN:{' '}
                    {rx.prescribing_doctor?.mdcn_license})
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-full ${
                    rx.is_fulfilled
                      ? 'bg-[#e1f4df] text-[#0f3e17]'
                      : 'bg-[#ebf0f8] text-[#4865ff]'
                  }`}
                >
                  {rx.is_fulfilled ? 'DISPENSED' : 'PENDING FULFILLMENT'}
                </span>
              </div>

              <div className="border border-[#efeeeb] rounded-xl overflow-hidden bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f8f3eb] text-[#080331] font-semibold">
                    <tr>
                      <th className="p-2.5">Medication</th>
                      <th className="p-2.5">Dosage</th>
                      <th className="p-2.5">Frequency</th>
                      <th className="p-2.5">Duration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#efeeeb]">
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

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={rx.is_fulfilled || dispensingId === rx.prescription_id}
                  onClick={() => handleFulfill(rx.prescription_id)}
                  className={`px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 transition ${
                    rx.is_fulfilled
                      ? 'bg-neutral-200 text-neutral-500 cursor-not-allowed'
                      : 'bg-[#0a3922] text-white hover:bg-[#0f3e17]'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    {rx.is_fulfilled
                      ? 'Dispensed (Locked)'
                      : dispensingId === rx.prescription_id
                      ? 'Updating...'
                      : 'Mark as Fulfilled / Dispensed'}
                  </span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Diagnostic Lab Requests */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-[#0f3e17]" />
          <h2 className="font-serif text-xl text-[#080331]">
            Diagnostic Lab Requests &amp; Referrals ({labRequests.length})
          </h2>
        </div>
        {labRequests.length === 0 ? (
          <p className="text-xs text-[#747679]">No active diagnostic lab requisitions for this patient.</p>
        ) : (
          labRequests.map((lab: any, idx: number) => (
            <div
              key={`${lab.consultation_id}-${idx}`}
              className="p-4 rounded-2xl bg-[#f8f3eb] border border-neutral-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <strong className="text-[#080331] block">
                  Encounter #{String(lab.consultation_id || '').slice(0, 8).toUpperCase()}
                </strong>
                <span className="text-[#747679]">
                  {typeof lab.requests === 'string'
                    ? lab.requests
                    : lab.requests?.tests || JSON.stringify(lab.requests)}
                </span>
              </div>
              <span className="font-semibold text-[#4865ff] bg-white px-3 py-1 rounded-full border border-neutral-200 self-start">
                AUTHORIZED
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
