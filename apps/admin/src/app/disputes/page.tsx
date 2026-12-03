'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Search,
  RefreshCcw,
  UserCheck,
  Clock,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { adminApiFetch } from '@/lib/api-client';

interface LiveBookingRow {
  id: string;
  booking_type: string;
  status: string;
  payment_status: string;
  triage_flagged: boolean;
  created_at: string;
  patient?: { id: string; public_id: string; name: string; email?: string | null };
  doctor?: { id: string; public_id: string; name: string; role?: string } | null;
  consultation?: {
    id: string;
    start_time?: string | null;
    end_time?: string | null;
    mode?: string;
    notes?: any;
  } | null;
  payments?: Array<{
    id: string;
    amount: string | number;
    provider?: string;
    provider_reference?: string;
    status?: string;
  }>;
}

function formatNgn(val: number) {
  return Math.round(val).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export default function AdminDisputesPage() {
  const [query, setQuery] = useState('');
  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({});
  const [bookings, setBookings] = useState<LiveBookingRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadBookings = useCallback(async (searchQuery = '') => {
    setIsLoading(true);
    const qs = searchQuery.trim()
      ? `?q=${encodeURIComponent(searchQuery.trim())}`
      : '';
    const res = await adminApiFetch<LiveBookingRow[]>(`/api/v1/admin/bookings${qs}`);
    setIsLoading(false);

    if (!res.ok) {
      setErrorMessage(res.errorMessage || 'Failed to load live booking records.');
      return;
    }

    setErrorMessage(null);
    setBookings(Array.isArray(res.data) ? res.data : []);
  }, []);

  useEffect(() => {
    const debounce = window.setTimeout(() => {
      void loadBookings(query);
    }, 250);
    return () => window.clearTimeout(debounce);
  }, [query, loadBookings]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadBookings(query);
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [query, loadBookings]);

  const handleResolve = async (bookingId: string, action: 'REFUND' | 'REASSIGN') => {
    setErrorMessage(null);
    setStatusMessage(null);
    const res = await adminApiFetch(
      `/api/v1/admin/disputes/${encodeURIComponent(bookingId)}/resolve`,
      {
        method: 'POST',
        body: JSON.stringify({ action, note: noteInputs[bookingId] || undefined }),
      },
    );
    if (!res.ok) {
      setErrorMessage(res.errorMessage || `Failed to execute ${action} on booking ${bookingId}.`);
      return;
    }
    setStatusMessage(
      action === 'REFUND'
        ? `Booking ${bookingId.slice(0, 8)} refunded and recorded in audit_log.`
        : `Booking ${bookingId.slice(0, 8)} confirmed for reassignment and recorded in audit_log.`,
    );
    setNoteInputs((prev) => ({ ...prev, [bookingId]: '' }));
    void loadBookings(query);
  };

  return (
    <div className="w-full space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="eyebrow-label text-[#ff643b] bg-[#ffede8] px-3 py-1 rounded-full border border-[#ff643b]/30">
            Module 4 • Bookings, Payments &amp; Dispute Resolution
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
            Universal Booking &amp; Payment Inspection
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            Live lookup of Patient bookings, clinician assignments, Paystack references, and dispute resolution.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadBookings(query)}
          className="bg-white border border-neutral-200 text-[#080331] px-4 py-2.5 rounded-full text-xs font-semibold hover:bg-[#f8f3eb] inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Bookings</span>
        </button>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-[#ffede8] border border-[#ff643b]/40 text-xs text-[#080331] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-[#ff643b] shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {statusMessage && (
        <div className="p-4 rounded-2xl bg-[#e1f4df] border border-[#b1dbb8] text-xs text-[#0f3e17] font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#31ce01] shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Universal Lookup Bar */}
      <div className="bg-white rounded-3xl p-6 border border-[#efeeeb] shadow-xs">
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Booking UUID, Patient ID (PAT-...), Doctor ID (DOC-/LOC-...), or Paystack reference..."
            className="w-full text-xs sm:text-sm font-mono border border-neutral-200 rounded-2xl pl-11 pr-4 py-3.5 bg-[#f8f3eb]/30 focus:outline-none focus:border-[#4865ff]"
          />
        </div>
      </div>

      {/* Live Booking Inspection Cards */}
      <div className="space-y-5">
        {bookings.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 border border-[#efeeeb] text-center text-xs text-[#747679]">
            {isLoading
              ? 'Loading live bookings and payment records...'
              : 'No bookings or payment transactions found yet.'}
          </div>
        ) : (
          bookings.map((item) => {
            const latestPayment = item.payments?.[0];
            const amountNgn = latestPayment ? Number(latestPayment.amount || 0) : 0;
            const soapCompleted = Boolean(item.consultation?.notes);
            return (
              <div
                key={item.id}
                className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-5"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-neutral-100">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold bg-[#f8f3eb] px-2.5 py-1 rounded border border-neutral-200 text-[#080331]">
                        {item.id}
                      </span>
                      {latestPayment?.provider_reference && (
                        <span className="font-mono text-[11px] bg-[#ebf0f8] text-[#4865ff] px-2.5 py-0.5 rounded-full font-semibold">
                          Ref: {latestPayment.provider_reference}
                        </span>
                      )}
                      <span
                        className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${
                          item.status === 'CANCELLED' || item.payment_status === 'REFUNDED'
                            ? 'bg-neutral-200 text-[#222326]'
                            : item.status === 'COMPLETED'
                            ? 'bg-[#e1f4df] text-[#0f3e17]'
                            : 'bg-[#ffede8] text-[#ff643b]'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <div className="text-xs text-[#747679]">
                      Patient:{' '}
                      <strong className="text-[#080331]">
                        {item.patient?.name || 'Patient'} ({item.patient?.public_id || '—'})
                      </strong>{' '}
                      • Clinician:{' '}
                      <strong className="text-[#080331]">
                        {item.doctor
                          ? `${item.doctor.name} (${item.doctor.public_id})`
                          : 'Unassigned (Lobby Queue)'}
                      </strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={item.payment_status === 'REFUNDED'}
                      onClick={() => handleResolve(item.id, 'REFUND')}
                      className="bg-white text-[#ff643b] border border-[#ff643b]/40 px-4 py-2 rounded-full text-xs font-semibold hover:bg-[#ffede8] transition inline-flex items-center gap-1.5 disabled:opacity-40"
                    >
                      <RefreshCcw className="w-3.5 h-3.5" />
                      <span>Issue Refund / Credit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResolve(item.id, 'REASSIGN')}
                      className="bg-[#0a3922] text-white px-4 py-2 rounded-full text-xs font-semibold hover:bg-[#0f3e17] transition inline-flex items-center gap-1.5"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Confirm / Reassign</span>
                    </button>
                  </div>
                </div>

                {/* Inspection View Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-[#f8f3eb]">
                    <span className="text-[10px] uppercase font-semibold text-[#747679] block">
                      Payment Status
                    </span>
                    <strong className="text-[#080331] font-mono">
                      ₦{formatNgn(amountNgn)} ({item.payment_status})
                    </strong>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#f8f3eb]">
                    <span className="text-[10px] uppercase font-semibold text-[#747679] block">
                      Booking Created
                    </span>
                    <strong className="text-[#0f3e17] inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#31ce01]" />{' '}
                      {new Date(item.created_at).toLocaleString()}
                    </strong>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#f8f3eb]">
                    <span className="text-[10px] uppercase font-semibold text-[#747679] block">
                      Session Window
                    </span>
                    <strong className="text-[#080331] font-mono inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#ff643b]" />{' '}
                      {item.consultation?.start_time
                        ? new Date(item.consultation.start_time).toLocaleTimeString()
                        : 'Pending'}{' '}
                      →{' '}
                      {item.consultation?.end_time
                        ? new Date(item.consultation.end_time).toLocaleTimeString()
                        : 'Open'}
                    </strong>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#f8f3eb]">
                    <span className="text-[10px] uppercase font-semibold text-[#747679] block">
                      SOAP Documentation
                    </span>
                    <strong className={soapCompleted ? 'text-[#0f3e17]' : 'text-[#747679]'}>
                      {soapCompleted ? 'Recorded' : 'Not signed yet'}
                    </strong>
                  </div>
                </div>

                {/* Optional note attached to Refund / Reassign action */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={noteInputs[item.id] || ''}
                    onChange={(e) =>
                      setNoteInputs((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Optional dispute note to include when executing Refund or Reassign..."
                    className="flex-1 text-xs border border-neutral-200 rounded-xl px-3.5 py-2"
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
