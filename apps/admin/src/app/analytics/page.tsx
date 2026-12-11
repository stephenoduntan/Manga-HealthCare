'use client';

import React, { useEffect, useState } from 'react';
import {
  Search,
  RefreshCcw,
  UserCheck,
  Clock,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Sliders,
} from 'lucide-react';
import { adminApiFetch } from '@/lib/api-client';
import {
  useAdminAnalytics,
  useAdminPricingConfig,
  useUpdateAdminPricingConfig,
} from '@/hooks/use-admin-queries';

interface ChannelBreakdownRow {
  mode: 'VIDEO' | 'AUDIO' | 'CHAT';
  count: number;
  percent: number;
}

interface DoctorPayoutRow {
  doctor_id: string;
  doctor_public_id: string;
  doctor_name: string;
  doctor_role: string;
  consultations_count: number;
  accrued_naira: number;
  payout_status: string;
}

interface AnalyticsResponse {
  completed_consultations: number;
  total_bookings: number;
  followup_bookings: number;
  followup_conversion_rate: number;
  average_doctor_rating: number | null;
  rated_consultations_count: number;
  gross_revenue_naira: number;
  biweekly_doctor_payouts_naira: number;
  platform_net_naira: number;
  emergency_redirects_halted: number;
  channel_breakdown: ChannelBreakdownRow[];
  doctor_payout_ledger: DoctorPayoutRow[];
  portal_summary?: {
    patients: number;
    doctors: number;
    partners: number;
    pending_doctors: number;
    pending_partners: number;
  };
  server_timestamp?: string;
}

interface LiveBookingRow {
  id: string;
  status: string;
  payment_status: string;
  created_at: string;
  patient?: { public_id?: string; name?: string };
  doctor?: { public_id?: string; name?: string } | null;
  consultation?: { start_time?: string | null; end_time?: string | null } | null;
  payments?: Array<{ amount?: number | string }>;
}

const EMPTY_ANALYTICS: AnalyticsResponse = {
  completed_consultations: 0,
  total_bookings: 0,
  followup_bookings: 0,
  followup_conversion_rate: 0,
  average_doctor_rating: null,
  rated_consultations_count: 0,
  gross_revenue_naira: 0,
  biweekly_doctor_payouts_naira: 0,
  platform_net_naira: 0,
  emergency_redirects_halted: 0,
  channel_breakdown: [],
  doctor_payout_ledger: [],
};

function formatNgn(val: number) {
  return Math.round(val).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export default function AdminAnalyticsPage() {
  const [bookingLookupQuery, setBookingLookupQuery] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const {
    data,
    isLoading,
    error: queryError,
    refetch: loadAnalytics,
  } = useAdminAnalytics();
  const { data: pricingConfig } = useAdminPricingConfig();
  const updatePricingMutation = useUpdateAdminPricingConfig();

  const [generalFee, setGeneralFee] = useState('10000');
  const [generalFollowupFee, setGeneralFollowupFee] = useState('5000');
  const [mentalFee, setMentalFee] = useState('15000');
  const [mentalFollowupFee, setMentalFollowupFee] = useState('7500');
  const [commissionPercent, setCommissionPercent] = useState('20');

  useEffect(() => {
    if (!pricingConfig) return;
    if (pricingConfig.general_consultation_fee !== undefined) {
      setGeneralFee(String(pricingConfig.general_consultation_fee));
    }
    if (pricingConfig.general_followup_fee !== undefined) {
      setGeneralFollowupFee(String(pricingConfig.general_followup_fee));
    }
    if (pricingConfig.mental_health_consultation_fee !== undefined) {
      setMentalFee(String(pricingConfig.mental_health_consultation_fee));
    }
    if (pricingConfig.mental_health_followup_fee !== undefined) {
      setMentalFollowupFee(String(pricingConfig.mental_health_followup_fee));
    }
    if (pricingConfig.platform_commission_percent !== undefined) {
      setCommissionPercent(String(pricingConfig.platform_commission_percent));
    }
  }, [pricingConfig]);

  const handleSavePricingConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res: any = await updatePricingMutation.mutateAsync({
        general_consultation_fee: Number(generalFee) || 10000,
        general_followup_fee: Number(generalFollowupFee) || 0,
        mental_health_consultation_fee: Number(mentalFee) || 15000,
        mental_health_followup_fee: Number(mentalFollowupFee) || 0,
        platform_commission_percent: Number(commissionPercent),
      });
      setStatusMessage(res?.message || 'Platform consultation fees and commission rate saved.');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to update platform pricing settings.');
    }
  };

  const analytics: AnalyticsResponse = (data?.analytics as AnalyticsResponse) || EMPTY_ANALYTICS;
  const bookings: LiveBookingRow[] = Array.isArray(data?.bookings) ? data.bookings : [];
  const effectiveError = errorMessage || (queryError ? (queryError as Error).message : null);

  const handleResolveBooking = async (bookingId: string, action: 'REFUND' | 'REASSIGN') => {
    setErrorMessage(null);
    setStatusMessage(null);
    const res = await adminApiFetch(
      `/api/v1/admin/disputes/${encodeURIComponent(bookingId)}/resolve`,
      {
        method: 'POST',
        body: JSON.stringify({ action }),
      },
    );
    if (!res.ok) {
      setErrorMessage(res.errorMessage || `Failed to execute ${action}.`);
      return;
    }
    setStatusMessage(
      action === 'REFUND'
        ? `Refund triggered for ${bookingId.slice(0, 8)} and logged to audit_log.`
        : `Booking ${bookingId.slice(0, 8)} confirmed for reassignment and logged.`,
    );
    void loadAnalytics();
  };

  const handleExportPayoutCsv = () => {
    const ledger = analytics.doctor_payout_ledger || [];
    if (ledger.length === 0) return;

    const rows = [
      ['practitioner_id', 'clinician_name', 'role', 'paid_visits', 'payout_status', 'accrued_ngn'],
      ...ledger.map((row) => [
        row.doctor_public_id,
        row.doctor_name,
        row.doctor_role,
        row.consultations_count,
        row.payout_status,
        row.accrued_naira,
      ]),
    ];

    const csv = rows
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `manga-doctor-payout-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const filteredBookings = bookings.filter((b) => {
    const q = bookingLookupQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      b.id.toLowerCase().includes(q) ||
      (b.patient?.public_id || '').toLowerCase().includes(q) ||
      (b.patient?.name || '').toLowerCase().includes(q)
    );
  });

  const payoutLedger = analytics.doctor_payout_ledger || [];
  const channelBreakdown = analytics.channel_breakdown || [];

  return (
    <div className="w-full space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-8">
        <div>
          {/* <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            Beta Analytics &amp; Booking Disputes (/admin/analytics)
          </span> */}
          <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
            Revenue, Follow-Ups &amp; Payout Ledgers
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            Live Paystack revenue aggregations, completed consultations, and biweekly doctor accrued payouts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadAnalytics()}
          className="bg-white border border-neutral-200 text-[#080331] px-4 py-2.5 rounded-full text-xs font-semibold hover:bg-[#f8f3eb] inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          {/* <span>Refresh Metrics</span> */}
        </button>
      </div>

      {effectiveError && (
        <div className="p-4 rounded-lg bg-[#ffede8] border border-[#ff643b]/40 text-xs text-[#080331] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-[#ff643b] shrink-0" />
          <span>{effectiveError}</span>
        </div>
      )}

      {statusMessage && (
        <div className="p-4 rounded-lg bg-[#e1f4df] border border-[#b1dbb8] text-xs text-[#0f3e17] font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#31ce01] shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Bento Stat Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#ebf0f8] p-6 rounded-xl border border-[#4865ff]/20 space-y-2">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-[#4865ff]">
            Total Gross Revenue
          </span>
          <div className="text-3xl font-serif text-[#080331]">
            {isLoading ? '—' : `₦${formatNgn(analytics.gross_revenue_naira)}`}
          </div>
          <span className="text-[11px] text-[#0f3e17] font-semibold block">
            Platform Margin: ₦{formatNgn(analytics.platform_net_naira)}
          </span>
        </div>

        <div className="bg-[#e1f4df] p-6 rounded-xl border border-[#b1dbb8] space-y-2">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-[#0f3e17]">
            Doctor Accrued Ledger
          </span>
          <div className="text-3xl font-serif text-[#080331]">
            {isLoading ? '—' : `₦${formatNgn(analytics.biweekly_doctor_payouts_naira)}`}
          </div>
          <p className="text-[11px] text-[#747679]">Settled biweekly on 1st &amp; 15th</p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-neutral-200 shadow-xs space-y-2">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-[#080331]">
            Completed Consultations
          </span>
          <div className="text-3xl font-serif text-[#080331]">
            {isLoading ? '—' : analytics.completed_consultations}
          </div>
          <p className="text-[11px] text-[#747679]">
            {analytics.average_doctor_rating !== null
              ? `Avg Rating: ${analytics.average_doctor_rating} / 5.0 (${analytics.rated_consultations_count})`
              : 'No consultation ratings yet'}
          </p>
        </div>

        <div className="bg-[#f8f3eb] p-6 rounded-xl border border-neutral-300 space-y-2">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-[#ff643b]">
            Follow-Up Conversion
          </span>
          <div className="text-3xl font-serif text-[#080331]">
            {isLoading ? '—' : `${analytics.followup_conversion_rate}%`}
          </div>
          <p className="text-[11px] text-[#747679]">
            {analytics.followup_bookings} follow-ups of {analytics.total_bookings} bookings •{' '}
            {analytics.emergency_redirects_halted} emergency halts
          </p>
        </div>
      </div>

      {/* Live Booking & Dispute Quick Lookup */}
      <div className="bg-white rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100">
          <div>
            {/* <span className="eyebrow-label text-[#ff643b] bg-[#ffede8] px-3 py-1 rounded-full">
              Ops Governance
            </span> */}
            <h2 className="font-serif text-2xl text-[#080331] font-normal mt-2">
              Recent Bookings &amp; Dispute Intervention
            </h2>
            <p className="text-xs text-[#747679] mt-0.5">
              Live bookings captured from the Patient portal with refund or reassignment controls.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={bookingLookupQuery}
              onChange={(e) => setBookingLookupQuery(e.target.value)}
              placeholder="Filter Booking ID or PAT-XXXX..."
              className="w-full text-xs font-mono border border-neutral-200 rounded-full pl-9 pr-4 py-2.5 bg-[#f8f3eb]/40"
            />
          </div>
        </div>

        <div className="space-y-4">
          {filteredBookings.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#747679]">
              {isLoading ? 'Loading live bookings...' : 'No bookings recorded yet.'}
            </div>
          ) : (
            filteredBookings.map((item) => {
              const fee = Number(item.payments?.[0]?.amount || 0);
              return (
                <div
                  key={item.id}
                  className="p-5 rounded-lg bg-[#f8f3eb]/60 border border-neutral-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold bg-white px-2.5 py-0.5 rounded border border-neutral-200 text-[#080331]">
                        {item.id}
                      </span>
                      <strong className="text-sm text-[#080331]">
                        {item.patient?.name || 'Patient'} ({item.patient?.public_id || '—'})
                      </strong>
                      <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#e1f4df] text-[#0f3e17]">
                        {item.status}
                      </span>
                    </div>

                    <div className="text-xs text-[#747679]">
                      Assigned:{' '}
                      <strong className="text-[#080331]">
                        {item.doctor
                          ? `${item.doctor.name} (${item.doctor.public_id})`
                          : 'Unassigned'}
                      </strong>{' '}
                      • Fee: <strong>₦{formatNgn(fee)} ({item.payment_status})</strong>
                    </div>

                    <div className="text-[11px] font-mono text-[#0f3e17] inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>
                        Created: {new Date(item.created_at).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={item.payment_status === 'REFUNDED'}
                      onClick={() => handleResolveBooking(item.id, 'REFUND')}
                      className="bg-white text-[#ff643b] border border-[#ff643b]/40 px-4 py-2 rounded-full text-xs font-semibold hover:bg-[#ffede8] transition inline-flex items-center gap-1.5 disabled:opacity-40"
                    >
                      <RefreshCcw className="w-3.5 h-3.5" />
                      <span>Trigger Refund</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResolveBooking(item.id, 'REASSIGN')}
                      className="bg-[#0a3922] text-white px-4 py-2 rounded-full text-xs font-semibold hover:bg-[#0f3e17] transition inline-flex items-center gap-1.5"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Re-Assign</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Consultation Mode Breakdown */}
      <div className="bg-white rounded-xl p-6 sm:p-8 space-y-6">
        <h3 className="font-serif text-2xl text-[#080331] font-normal">
          Consultations by Channel Mode
        </h3>

        <div className="border border-neutral-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#ebf0f8] text-[#080331] font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="p-3.5">Consultation Mode</th>
                <th className="p-3.5">Sessions Recorded</th>
                <th className="p-3.5 text-right">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 text-[#222326]">
              {channelBreakdown.length === 0 ? (
                <tr>
                  <td colSpan={3} className="p-6 text-center text-xs text-[#747679]">
                    No consultation sessions recorded yet.
                  </td>
                </tr>
              ) : (
                channelBreakdown.map((row) => (
                  <tr key={row.mode} className="hover:bg-[#f8f3eb]/40 transition">
                    <td className="p-3.5 font-mono font-semibold">{row.mode}</td>
                    <td className="p-3.5 font-mono font-bold text-[#080331]">{row.count}</td>
                    <td className="p-3.5 text-right font-mono font-bold text-[#080331]">
                      {row.percent}%
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Platform Consultation Fees & Commission Split Configuration */}
      <form
        onSubmit={handleSavePricingConfig}
        className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#0a3922]" />
              <h3 className="font-serif text-2xl text-[#080331] font-normal">
                Platform Consultation Fees &amp; Clinician Commission
              </h3>
            </div>
            <p className="text-xs text-[#747679] mt-1">
              Centralize consultation fees, follow-up pricing, and platform percentage split across
              General Practitioners, Psychiatrists, Counsellors, and Clinical Psychologists.
            </p>
          </div>
          <span className="bg-[#e1f4df] text-[#0f3e17] px-3 py-1 rounded-full text-xs font-semibold border border-[#b1dbb8]">
            Clinician Payout Share: {Math.max(0, 100 - (Number(commissionPercent) || 0))}%
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-[#080331] mb-1">
              General Consultation (₦)
            </label>
            <input
              type="number"
              min={500}
              required
              value={generalFee}
              onChange={(e) => setGeneralFee(e.target.value)}
              className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 font-mono bg-[#f8f3eb]/20"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#080331] mb-1">
              General Follow-Up (₦)
            </label>
            <input
              type="number"
              min={0}
              required
              value={generalFollowupFee}
              onChange={(e) => setGeneralFollowupFee(e.target.value)}
              className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 font-mono bg-[#f8f3eb]/20"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#080331] mb-1">
              Mental Health / Psych (₦)
            </label>
            <input
              type="number"
              min={500}
              required
              value={mentalFee}
              onChange={(e) => setMentalFee(e.target.value)}
              className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 font-mono bg-[#f8f3eb]/20"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#080331] mb-1">
              Mental Health Follow-Up (₦)
            </label>
            <input
              type="number"
              min={0}
              required
              value={mentalFollowupFee}
              onChange={(e) => setMentalFollowupFee(e.target.value)}
              className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 font-mono bg-[#f8f3eb]/20"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#080331] mb-1">
              Platform Commission (%)
            </label>
            <input
              type="number"
              min={0}
              max={90}
              step="0.5"
              required
              value={commissionPercent}
              onChange={(e) => setCommissionPercent(e.target.value)}
              className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 font-mono bg-[#ebf0f8]/50"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-[11px] text-[#747679]">
            Applies automatically at Paystack checkout and clinician biweekly payout ledger
            calculations.
          </p>
          <button
            type="submit"
            disabled={updatePricingMutation.isPending}
            className="bg-[#0a3922] text-white px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#0f3e17] disabled:opacity-50"
          >
            {updatePricingMutation.isPending ? 'Saving Fee Schedule...' : 'Save Platform Pricing'}
          </button>
        </div>
      </form>

      {/* Biweekly Doctor Payout Ledger Export */}
      <div className="bg-white rounded-xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-2xl text-[#080331] font-normal">
              Biweekly Doctor Payout Ledger 
              {/* (<code className="font-mono text-lg">doctor_accrued_fee</code>) */}
            </h3>
            <p className="text-xs text-[#747679]">
              Real practitioner accrued balances calculated from verified Paystack payments.
            </p>
          </div>
          <button
            type="button"
            disabled={payoutLedger.length === 0}
            onClick={handleExportPayoutCsv}
            className="bg-[#0a3922] text-white px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#0f3e17] disabled:opacity-40"
          >
            Export Payout Ledger CSV
          </button>
        </div>

        <div className="border border-neutral-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#e1f4df] text-[#0f3e17] font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="p-3.5">Practitioner ID</th>
                <th className="p-3.5">Clinician Name</th>
                <th className="p-3.5">Paid Visits</th>
                <th className="p-3.5">Ledger Status</th>
                <th className="p-3.5 text-right">Accrued Payout (NGN)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 text-[#222326]">
              {payoutLedger.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-xs text-[#747679]">
                    No clinician payouts accrued yet. Payout balances appear automatically once patient payments succeed.
                  </td>
                </tr>
              ) : (
                payoutLedger.map((row) => (
                  <tr key={row.doctor_id} className="hover:bg-[#f8f3eb]/40">
                    <td className="p-3.5 font-mono font-bold">{row.doctor_public_id}</td>
                    <td className="p-3.5">
                      {row.doctor_name}{' '}
                      <span className="text-[10px] font-mono text-[#747679]">({row.doctor_role})</span>
                    </td>
                    <td className="p-3.5 font-mono">{row.consultations_count}</td>
                    <td className="p-3.5">
                      <span className="bg-[#ebf0f8] text-[#4865ff] px-2.5 py-0.5 rounded-full font-semibold text-[10px]">
                        {row.payout_status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right font-mono font-bold">
                      ₦{formatNgn(row.accrued_naira)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
