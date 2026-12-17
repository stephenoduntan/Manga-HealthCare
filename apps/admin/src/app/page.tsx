'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { WarmSkeleton } from '@manga/design-system';
import {
  Activity,
  Users,
  Clock,
  AlertTriangle,
  UserCheck,
  ShieldCheck,
  CheckCircle2,
  X,
  Plus,
  RefreshCw,
  Building2,
  Stethoscope,
  UserPlus,
} from 'lucide-react';
import { adminApiFetch } from '@/lib/api-client';
import { useAdminLiveOps } from '@/hooks/use-admin-queries';
//import { PortalCapabilitiesSummary } from '@manga/portal-core/components/marketing/PortalCapabilitiesSummary';

interface LiveQueueItem {
  booking_id: string;
  patient_id: string;
  patient_name: string;
  patient_phone?: string;
  chief_complaint?: string;
  enqueued_at?: string;
  current_position?: number;
}

interface ActiveConsultationItem {
  id: string;
  start_time?: string | null;
  mode?: string;
  booking?: {
    id: string;
    patient?: { public_id?: string; name?: string };
    doctor?: { public_id?: string; name?: string };
  };
}

interface RecentRegistration {
  id: string;
  public_id: string;
  name: string;
  email?: string | null;
  role: string;
  created_at: string;
  doctor_profile?: { verification_status: string; specialty: string } | null;
  partner_profile?: {
    verification_status: string;
    facility_name: string;
    facility_type: string;
  } | null;
}

interface LiveOpsResponse {
  waiting_queue?: {
    queue_length: number;
    estimated_wait_minutes: number;
    is_surge: boolean;
    items: LiveQueueItem[];
  };
  average_wait_seconds?: number;
  active_consultations_count?: number;
  active_consultations?: ActiveConsultationItem[];
  online_clinicians_count?: number;
  online_clinicians?: any[];
  surge_alerts?: { active_surge: any; history: any[] };
  portal_summary?: {
    total_patients: number;
    total_doctors: number;
    verified_doctors: number;
    pending_doctors: number;
    total_partners: number;
    verified_partners: number;
    pending_partners: number;
    emergency_redirects_today: number;
  };
  recent_registrations?: RecentRegistration[];
  server_timestamp?: string;
}

function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function AdminOpsPage() {
  const {
    data: rawLiveOps,
    isLoading,
    isFetching,
    error: queryError,
    dataUpdatedAt,
    refetch: fetchLiveOps,
  } = useAdminLiveOps();
  const liveOps = (rawLiveOps || null) as LiveOpsResponse | null;
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const errorMessage = queryError ? (queryError as Error).message : null;
  const lastUpdated = dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString() : null;

  // Urgent Locum Dispatch Modal (clean empty inputs)
  const [isLocumModalOpen, setIsLocumModalOpen] = useState(false);
  const [locumName, setLocumName] = useState('');
  const [locumPhone, setLocumPhone] = useState('');
  const [locumEmail, setLocumEmail] = useState('');
  const [locumMdcn, setLocumMdcn] = useState('');
  const [locumSpecialty, setLocumSpecialty] = useState('Emergency / General Practice');
  const [dispatchSubmitting, setDispatchSubmitting] = useState(false);
  const [dispatchError, setDispatchError] = useState<string | null>(null);

  const handleDispatchLocum = async (e: React.FormEvent) => {
    e.preventDefault();
    setDispatchError(null);
    if (!locumName.trim() || !locumPhone.trim() || !locumMdcn.trim()) {
      setDispatchError('Locum full name, phone number, and MDCN license are required.');
      return;
    }

    setDispatchSubmitting(true);
    const res = await adminApiFetch<{ locum_public_id?: string; message?: string }>(
      '/api/v1/admin/locums/dispatch',
      {
        method: 'POST',
        body: JSON.stringify({
          name: locumName.trim(),
          phone: locumPhone.trim(),
          email: locumEmail.trim() || undefined,
          mdcn_license_number: locumMdcn.trim(),
          specialty: locumSpecialty.trim() || undefined,
        }),
      },
    );
    setDispatchSubmitting(false);

    if (!res.ok) {
      setDispatchError(res.errorMessage || 'Failed to dispatch urgent locum.');
      return;
    }

    setIsLocumModalOpen(false);
    setStatusBanner(
      res.data?.message ||
        `Locum ID ${res.data?.locum_public_id || ''} dispatched to ${locumName.trim()}.`,
    );
    setLocumName('');
    setLocumPhone('');
    setLocumEmail('');
    setLocumMdcn('');
    void fetchLiveOps();
  };

  const waitingQueue = liveOps?.waiting_queue?.items || [];
  const activeConsultations = liveOps?.active_consultations || [];
  const recentRegistrations = liveOps?.recent_registrations || [];
  const summary = liveOps?.portal_summary || {
    total_patients: 0,
    total_doctors: 0,
    verified_doctors: 0,
    pending_doctors: 0,
    total_partners: 0,
    verified_partners: 0,
    pending_partners: 0,
    emergency_redirects_today: 0,
  };
  const avgWaitSeconds = liveOps?.average_wait_seconds ?? 0;
  const activeSurge = liveOps?.surge_alerts?.active_surge;

  return (
    <div className="w-full space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          {/* <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            PRD Section 4.8 Live Operations
          </span> */}
          <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
            Cross-Portal Live Monitor
          </h1>
          <p className="text-xs sm:text-sm text-[#3d3d3d] mt-1">
            Real-time telemetry synced with Patient, Doctor, and Partner portals
          </p>
          <p className="text-xs sm:text-sm text-[#747679] mt-2">
            {lastUpdated ? ` • Last synced at ${lastUpdated}` : ''}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          <Link
            href="/users"
            className="bg-[#ff643b] text-white px-4 py-3 rounded-full text-xs font-semibold hover:brightness-110 transition inline-flex items-center gap-1.5 shadow-xs"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#e1f4df]" />
            <span>Onboard New User</span>
          </Link>
          <Link
            href="/activity"
            className="bg-white border border-neutral-200 text-[#080331] px-4 py-3 rounded-full text-xs font-semibold hover:bg-[#f8f3eb] transition inline-flex items-center gap-1.5"
          >
            <Activity className="w-3.5 h-3.5 text-[#4865ff]" />
            <span>Activity Feed</span>
          </Link>
          <button
            type="button"
            onClick={() => void fetchLiveOps()}
            className="bg-white border border-neutral-200 text-[#080331] px-4 py-3 rounded-full text-xs font-semibold hover:bg-[#f8f3eb] transition inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading || isFetching ? 'animate-spin' : ''}`} />
            {/* <span>Refresh Live</span> */}
          </button>
          {/* <button
            type="button"
            onClick={() => {
              setDispatchError(null);
              setIsLocumModalOpen(true);
            }}
            className="bg-[#ff643b] text-white px-6 py-3 rounded-full text-xs font-semibold uppercase tracking-wider hover:brightness-110 transition shadow-[0_8px_20px_rgba(255,100,59,0.3)] flex items-center justify-center gap-2 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Urgent Locum Dispatch</span>
          </button> */}
        </div>
      </div>

      {/* Admin Portal Core Operations Summary */}
      {/* <PortalCapabilitiesSummary portal="admin" compact /> */}

      {errorMessage && (
        <div className="p-4 rounded-lg bg-[#ffede8] border border-[#ff643b]/40 text-xs text-[#080331] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#ff643b] shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {statusBanner && (
        <div className="p-4 rounded-lg bg-[#e1f4df] border border-[#b1dbb8] text-xs text-[#0f3e17] font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#31ce01] shrink-0" />
          <span>{statusBanner}</span>
        </div>
      )}

      {activeSurge && (
        <div className="p-4 rounded-lg bg-[#ffede8] border border-[#ff643b] text-xs text-[#080331] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-[#ff643b] shrink-0" />
            <span>{activeSurge.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setIsLocumModalOpen(true)}
            className="px-4 py-1.5 rounded-full bg-[#ff643b] text-white font-semibold shrink-0"
          >
            Deploy Locum
          </button>
        </div>
      )}

      {/* Operations Telemetry Cards */}
      {isLoading && !liveOps && <WarmSkeleton variant="cards" count={4} />}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#ebf0f8] p-6 rounded-xl border border-[#4865ff]/20 space-y-1">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-[#4865ff]">
            Waiting Queue Depth
          </span>
          <div className="text-3xl font-serif text-[#080331]">
            {isLoading ? '—' : `${waitingQueue.length} Patient${waitingQueue.length === 1 ? '' : 's'}`}
          </div>
          <p className="text-[11px] text-[#747679]">
            Online Verified Clinicians: {liveOps?.online_clinicians_count ?? 0}
          </p>
        </div>

        <div className="bg-[#e1f4df] p-6 rounded-xl border border-[#b1dbb8] space-y-1">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-[#0f3e17]">
            Active Consultations
          </span>
          <div className="text-3xl font-serif text-[#080331]">
            {isLoading ? '—' : `${activeConsultations.length} Live Call${activeConsultations.length === 1 ? '' : 's'}`}
          </div>
          <p className="text-[11px] text-[#747679]">Doctors currently in session</p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-neutral-200 space-y-1">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-[#ff643b]">
            Average Lobby Wait
          </span>
          <div className="text-3xl font-serif text-[#080331]">
            {isLoading ? '—' : avgWaitSeconds > 0 ? formatDuration(avgWaitSeconds) : '00:00'}
          </div>
          <p className="text-[11px] text-[#747679]">Target threshold: &lt; 7 mins</p>
        </div>

        <div className="bg-[#ffede8] p-6 rounded-xl border border-[#ff643b]/20 space-y-1">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-[#ff643b]">
            Emergency Diverts (Today)
          </span>
          <div className="text-3xl font-serif text-[#080331]">
            {isLoading ? '—' : summary.emergency_redirects_today}
          </div>
          <p className="text-[11px] text-[#747679]">Halted &amp; routed to 112 / 767</p>
        </div>
      </div>

      {/* Live Cross-Portal Registry Telemetry */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-[#efeeeb] flex items-center justify-between">
          <div>
            <span className="text-[11px] uppercase tracking-wider font-semibold text-[#747679]">
              Registered Patients
            </span>
            <div className="text-2xl font-serif text-[#080331] mt-1">{summary.total_patients}</div>
            <p className="text-[11px] text-[#747679]">Patient Portal Accounts</p>
          </div>
          <Users className="w-7 h-7 text-[#4865ff]" />
        </div>

        <Link
          href="/verifications"
          className="bg-white p-5 rounded-xl border border-[#efeeeb] flex items-center justify-between hover:border-[#0a3922]/40 transition"
        >
          <div>
            <span className="text-[11px] uppercase tracking-wider font-semibold text-[#747679]">
              Clinicians (Verified / Pending)
            </span>
            <div className="text-2xl font-serif text-[#080331] mt-1">
              {summary.verified_doctors} /{' '}
              <span className="text-[#ff643b]">{summary.pending_doctors} pending</span>
            </div>
            <p className="text-[11px] text-[#747679]">Total profiles: {summary.total_doctors}</p>
          </div>
          <Stethoscope className="w-7 h-7 text-[#0a3922]" />
        </Link>

        <Link
          href="/verifications"
          className="bg-white p-5 rounded-xl border border-[#efeeeb] flex items-center justify-between hover:border-[#0a3922]/40 transition"
        >
          <div>
            <span className="text-[11px] uppercase tracking-wider font-semibold text-[#747679]">
              Partners (Verified / Pending)
            </span>
            <div className="text-2xl font-serif text-[#080331] mt-1">
              {summary.verified_partners} /{' '}
              <span className="text-[#ff643b]">{summary.pending_partners} pending</span>
            </div>
            <p className="text-[11px] text-[#747679]">Total facilities: {summary.total_partners}</p>
          </div>
          <Building2 className="w-7 h-7 text-[#ff643b]" />
        </Link>
      </div>

      {/* Live Lobby Waiting Queue Table */}
      <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-100">
          <div>
            <h2 className="font-serif text-2xl text-[#080331] font-normal">
              Waiting Patients (Instant Queue)
            </h2>
            <p className="text-xs text-[#747679] mt-0.5">
              Patients waiting in real time for the next available MDCN general practitioner or locum doctor.
            </p>
          </div>
          <span className="text-xs bg-[#e1f4df] text-[#0f3e17] px-3 py-1 rounded-full font-semibold">
            {waitingQueue.length} In Queue
          </span>
        </div>

        <div className="border border-neutral-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f8f3eb] text-[#747679] font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="p-3.5">Patient ID</th>
                <th className="p-3.5">Patient Name</th>
                <th className="p-3.5">Time in Queue</th>
                <th className="p-3.5">Triage Status</th>
                <th className="p-3.5">Chief Complaint</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 text-[#222326]">
              {waitingQueue.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-xs text-[#747679]">
                    {isLoading
                      ? 'Loading live instant lobby queue...'
                      : 'No patients are currently waiting in the instant lobby queue.'}
                  </td>
                </tr>
              ) : (
                waitingQueue.map((item) => {
                  const waitSec = item.enqueued_at
                    ? Math.max(0, Math.round((Date.now() - new Date(item.enqueued_at).getTime()) / 1000))
                    : 0;
                  const isOverThreshold = waitSec > 420;
                  return (
                    <tr key={item.booking_id} className="hover:bg-[#f8f3eb]/40 transition">
                      <td className="p-3.5 font-mono font-bold text-[#080331]">{item.patient_id}</td>
                      <td className="p-3.5 font-medium">{item.patient_name}</td>
                      <td className="p-3.5">
                        <span
                          className={`font-mono font-bold ${
                            isOverThreshold ? 'text-[#ff643b]' : 'text-[#080331]'
                          }`}
                        >
                          {formatDuration(waitSec)}
                        </span>
                        {isOverThreshold && (
                          <span className="ml-2 text-[10px] bg-[#ffede8] text-[#ff643b] px-2 py-0.5 rounded-full font-semibold">
                            Surge Alert (&gt;7m)
                          </span>
                        )}
                      </td>
                      <td className="p-3.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0f3e17] bg-[#e1f4df] px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3 text-[#31ce01]" />
                          <span>CLEARED</span>
                        </span>
                      </td>
                      <td className="p-3.5 text-[#747679]">
                        {item.chief_complaint || 'General Consultation'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Active Consultations Table */}
      <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-neutral-100">
          <div>
            <h3 className="font-serif text-2xl text-[#080331] font-normal">
              Active Consultations
            </h3>
            <p className="text-xs text-[#747679] mt-0.5">
              Live encounters currently active between patients and verified clinicians.
            </p>
          </div>
          <span className="text-xs font-mono font-semibold text-[#0f3e17]">
            {activeConsultations.length} Active
          </span>
        </div>

        <div className="border border-neutral-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#ebf0f8] text-[#080331] font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="p-3.5">Consultation ID</th>
                <th className="p-3.5">Patient</th>
                <th className="p-3.5">Attending Physician</th>
                <th className="p-3.5">Started At</th>
                <th className="p-3.5">Mode</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 text-[#222326]">
              {activeConsultations.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-xs text-[#747679]">
                    {isLoading
                      ? 'Checking active consultation rooms...'
                      : 'No live consultation sessions are active right now.'}
                  </td>
                </tr>
              ) : (
                activeConsultations.map((call) => (
                  <tr key={call.id} className="hover:bg-[#f8f3eb]/40 transition">
                    <td className="p-3.5 font-mono font-bold text-[#080331]">
                      {call.id.slice(0, 8)}...
                    </td>
                    <td className="p-3.5">
                      <strong>{call.booking?.patient?.name || 'Patient'}</strong>
                      <span className="block font-mono text-[10px] text-[#747679]">
                        {call.booking?.patient?.public_id || '—'}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <strong>{call.booking?.doctor?.name || 'Clinician'}</strong>
                      <span className="block font-mono text-[10px] text-[#747679]">
                        {call.booking?.doctor?.public_id || '—'}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono">
                      {call.start_time ? new Date(call.start_time).toLocaleTimeString() : '—'}
                    </td>
                    <td className="p-3.5">
                      <span className="text-[10px] bg-[#e1f4df] text-[#0f3e17] px-2 py-0.5 rounded-full font-semibold">
                        {call.mode || 'VIDEO'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Cross-Portal Registrations Feed */}
      <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
          <div>
            <h3 className="font-serif text-2xl text-[#080331] font-normal">
              Recent Cross-Portal Registrations
            </h3>
            <p className="text-xs text-[#747679] mt-0.5">
              Latest Patient, Doctor, and Partner signups captured in real time from the web and mobile portals.
            </p>
          </div>
          <Activity className="w-5 h-5 text-[#4865ff]" />
        </div>

        <div className="border border-neutral-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f8f3eb] text-[#747679] uppercase text-[11px] font-semibold">
              <tr>
                <th className="p-3.5">Public ID</th>
                <th className="p-3.5">Name / Facility</th>
                <th className="p-3.5">Portal Role</th>
                <th className="p-3.5">Email</th>
                <th className="p-3.5">Verification</th>
                <th className="p-3.5 text-right">Registered</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {recentRegistrations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-xs text-[#747679]">
                    {isLoading
                      ? 'Loading recent portal registrations...'
                      : 'No portal registrations recorded yet.'}
                  </td>
                </tr>
              ) : (
                recentRegistrations.map((u) => {
                  const verStatus =
                    u.doctor_profile?.verification_status ||
                    u.partner_profile?.verification_status ||
                    'ACTIVE';
                  return (
                    <tr key={u.id} className="hover:bg-[#f8f3eb]/40">
                      <td className="p-3.5 font-mono font-bold text-[#080331]">{u.public_id}</td>
                      <td className="p-3.5 font-medium">
                        {u.partner_profile?.facility_name || u.name}
                      </td>
                      <td className="p-3.5">
                        <span className="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-[#ebf0f8] text-[#4865ff] font-semibold">
                          {u.role}
                        </span>
                      </td>
                      <td className="p-3.5 text-[#747679]">{u.email || '—'}</td>
                      <td className="p-3.5">
                        <span
                          className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold ${
                            verStatus === 'PENDING'
                              ? 'bg-[#ffede8] text-[#ff643b]'
                              : 'bg-[#e1f4df] text-[#0f3e17]'
                          }`}
                        >
                          {verStatus}
                        </span>
                      </td>
                      <td className="p-3.5 text-right font-mono text-[11px] text-[#747679]">
                        {new Date(u.created_at).toLocaleString()}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Urgent Locum Dispatch Modal */}
      {isLocumModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 sm:p-8 space-y-5 relative border border-neutral-200">
            <button
              type="button"
              onClick={() => setIsLocumModalOpen(false)}
              className="absolute top-5 right-5 text-neutral-400 hover:text-neutral-700"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="eyebrow-label text-[#ff643b] bg-[#ffede8] px-3 py-1 rounded-full">
                Surge Protection
              </span>
              <h3 className="font-serif text-2xl text-[#080331] font-normal mt-2">
                Urgent Locum Dispatch &amp; ID Issuance
              </h3>
              <p className="text-xs text-[#747679] mt-1">
                Activate an MDCN-licensed locum physician and issue a live <code className="font-mono">LOC-XXXX</code> session credential.
              </p>
            </div>

            {dispatchError && (
              <div className="p-3 rounded-xl bg-[#ffede8] border border-[#ff643b]/40 text-xs text-[#080331]">
                {dispatchError}
              </div>
            )}

            <form onSubmit={handleDispatchLocum} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                  Locum Physician Name *
                </label>
                <input
                  type="text"
                  value={locumName}
                  onChange={(e) => setLocumName(e.target.value)}
                  placeholder="e.g. Dr. Ikenna Madu"
                  className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#4865ff] bg-[#f8f3eb]/20"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    value={locumPhone}
                    onChange={(e) => setLocumPhone(e.target.value)}
                    placeholder="+2348012345678"
                    className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                    Official Email
                  </label>
                  <input
                    type="email"
                    value={locumEmail}
                    onChange={(e) => setLocumEmail(e.target.value)}
                    placeholder="doctor@clinic.ng"
                    className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                    MDCN License Folio *
                  </label>
                  <input
                    type="text"
                    value={locumMdcn}
                    onChange={(e) => setLocumMdcn(e.target.value)}
                    placeholder="MDCN-XXXXX"
                    className="w-full text-sm font-mono border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20 font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                    Specialty
                  </label>
                  <input
                    type="text"
                    value={locumSpecialty}
                    onChange={(e) => setLocumSpecialty(e.target.value)}
                    className="w-full text-sm border border-neutral-200 rounded-xl px-4 py-2.5 bg-[#f8f3eb]/20"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsLocumModalOpen(false)}
                  className="text-xs font-semibold text-[#747679] px-4 py-2 hover:text-[#080331]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={dispatchSubmitting}
                  className="bg-[#ff643b] text-white px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:brightness-105 transition shadow-xs disabled:opacity-50"
                >
                  {dispatchSubmitting ? 'Dispatching...' : 'Authorize & Dispatch Locum'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
