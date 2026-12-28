'use client';

import React, { useEffect, useState } from 'react';
import { Clock, Wallet } from 'lucide-react';
import {
  DoctorPayoutBento,
  EmptyStateCard,
  WarmSkeleton,
} from '@manga/design-system';
import { getAuthSession } from '@manga/portal-core/lib/api-client';
import { useDoctorLedger } from '@manga/portal-core/hooks/use-portal-queries';

function formatNgn(val: number): string {
  return Math.round(val).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export default function DoctorLedgerPage() {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACCRUED' | 'PAID'>('ALL');
  const [doctorName, setDoctorName] = useState('Clinician');
  const [providerId, setProviderId] = useState('');
  const [verStatus, setVerStatus] = useState<'PENDING' | 'VERIFIED' | 'REJECTED'>('PENDING');

  const { data: ledgerData, isLoading } = useDoctorLedger(true);

  useEffect(() => {
    const session = getAuthSession();
    if (session?.user) {
      if (session.user.name) setDoctorName(session.user.name);
      if (session.user.public_id) setProviderId(session.user.public_id);
      const s = session.user.doctor_profile?.verification_status || session.user.verification_status;
      if (s) setVerStatus(s);
    }
  }, []);

  const ledgerEntries: any[] = Array.isArray(ledgerData?.entries) ? ledgerData.entries : [];
  const filtered = ledgerEntries.filter((entry) => {
    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'PAID') {
      return entry.payout_cycle_status === 'PAID_BIWEEKLY' || entry.payout_cycle_status === 'PAID';
    }
    return entry.payout_cycle_status === statusFilter;
  });

  return (
    <div className="w-full space-y-8">
      <div>
        {/* <span className="eyebrow-label text-[#4865ff] bg-[#ebf0f8] px-3 py-1 rounded-full">
          Biweekly Provider Ledger (/doctor/ledger)
        </span> */}
        <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
          Earnings Activity
        </h1>
        <p className="text-xs sm:text-sm text-[#747679] mt-1">
          Live per-consultation fee accruals settled biweekly.
        </p>
      </div>

      {isLoading ? (
        <WarmSkeleton variant="cards" count={3} />
      ) : (
        <div className="space-y-4">
          <DoctorPayoutBento
            doctorName={doctorName}
            providerId={providerId || 'DOC-PENDING'}
            totalPatientsSeen={ledgerData?.completed_consultations ?? ledgerEntries.length}
            accruedFeesNgn={ledgerData?.total_accrued_ngn ?? 0}
            daysUntilBiweeklyPayout={ledgerData?.settlement_schedule?.countdown?.days ?? 3}
            verificationStatus={verStatus}
          />
          {(Number(ledgerData?.active_bonus_percent || 0) > 0 ||
            Number(ledgerData?.penalties_deducted_ngn || 0) > 0) && (
            <div className="flex flex-wrap gap-3 text-xs">
              {Number(ledgerData?.active_bonus_percent || 0) > 0 && (
                <div className="px-4 py-2.5 rounded-xl bg-[#e1f4df] border border-[#b1dbb8] text-[#0f3e17] font-semibold">
                  Active Bonus: {ledgerData.active_bonus_percent}% Commission Reduction Applied to Next Consultation
                </div>
              )}
              {Number(ledgerData?.penalties_deducted_ngn || 0) > 0 && (
                <div className="px-4 py-2.5 rounded-xl bg-[#ffede8] border border-[#ff643b]/40 text-[#c93b18] font-semibold">
                  No-Attendance Penalties Deducted: -₦
                  {formatNgn(Number(ledgerData.penalties_deducted_ngn))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="font-serif text-2xl text-[#080331] font-normal">
            Itemized Settlement Entries
          </h2>
          <div className="flex gap-2 bg-[#f8f3eb] p-1 rounded-full border border-neutral-200 text-xs">
            {(['ALL', 'ACCRUED', 'PAID'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3.5 py-1.5 rounded-full font-semibold transition ${
                  statusFilter === status ? 'bg-[#0a3922] text-white' : 'text-[#747679]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <WarmSkeleton variant="table" count={3} />
        ) : filtered.length === 0 ? (
          <EmptyStateCard
            icon={<Wallet className="w-6 h-6" />}
            title="No payout entries accrued yet"
            description="Your 80% clinician share will populate here automatically as paid consultations are completed."
            actionLabel="Return to Workspace"
            actionHref="/dashboard"
          />
        ) : (
          <div className="border border-neutral-200 rounded-lg overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#ebf0f8] text-[#080331] font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="p-3.5">Booking / Reference</th>
                  <th className="p-3.5">Timestamp</th>
                  <th className="p-3.5">Ledger Status</th>
                  <th className="p-3.5 text-right">Provider Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 text-[#222326]">
                {filtered.map((item: any) => (
                  <tr key={item.id} className="hover:bg-[#f8f3eb]/40 transition">
                    <td className="p-3.5">
                      <strong className="font-mono text-[#080331] block">
                        {item.booking_id?.slice(0, 8)}
                      </strong>
                      <span className="text-[11px] font-mono text-[#747679]">
                        {item.provider_reference}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono text-[11px] text-[#0f3e17]">
                      <div className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{new Date(item.created_at).toLocaleString()}</span>
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${
                          item.payout_cycle_status === 'PENALTY_DEDUCTED'
                            ? 'bg-[#ffede8] text-[#c93b18]'
                            : 'bg-[#ebf0f8] text-[#4865ff]'
                        }`}
                      >
                        {item.payout_cycle_status}
                      </span>
                    </td>
                    <td
                      className={`p-3.5 text-right font-mono font-bold ${
                        Number(item.doctor_accrued_fee || 0) < 0
                          ? 'text-[#c93b18]'
                          : 'text-[#080331]'
                      }`}
                    >
                      {Number(item.doctor_accrued_fee || 0) < 0 ? '-' : ''}₦
                      {formatNgn(Math.abs(Number(item.doctor_accrued_fee || 0)))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
