'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { WarmSkeleton, EmptyStateCard } from '@manga/design-system';
import {
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { authorizedApiFetch } from '@manga/portal-core/lib/api-client';
import { PartnerPatientRecordView } from '@manga/portal-core/components/partner/PartnerPatientRecordView';
import { usePartnerProfile } from '@manga/portal-core/hooks/use-portal-queries';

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
      <div className="bg-white rounded-xl p-6 border border-[#efeeeb] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#747679] block">
            Verified Patient Record
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#080331] mt-0.5">
            {summary.name} <span className="text-[#4865ff] font-mono text-lg">({summary.public_id})</span>
          </h1>
          <p className="text-xs text-[#747679] mt-1">
            Preferred Languages: {(summary.preferred_languages || ['English']).join(', ')}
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
          className={`p-4 rounded-lg border text-xs flex items-center gap-2.5 ${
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

      <PartnerPatientRecordView
        result={data}
        onFulfillPrescription={handleFulfill}
        fulfillingRxId={dispensingId}
        onResultUploaded={() => {
          void queryClient.invalidateQueries({ queryKey: ['partner', 'lookup', patientId] });
        }}
      />
    </div>
  );
}
