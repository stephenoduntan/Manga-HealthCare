'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Calendar,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Lock,
  MessageSquare,
  PhoneCall,
  Pill,
  Search,
  Stethoscope,
  User,
  X,
} from 'lucide-react';
import { EmptyStateCard, WarmSkeleton } from '@manga/design-system';
import { authorizedApiFetch, getApiBaseUrl } from '@manga/portal-core/lib/api-client';
import {
  useConsultationMessages,
  useUserBookings,
} from '@manga/portal-core/hooks/use-portal-queries';

type StatusTab = 'ALL' | 'UPCOMING' | 'COMPLETED' | 'NO_ATTENDANCE' | 'CANCELLED';
type ModeFilter = 'ALL' | 'SCHEDULED' | 'INSTANT';

export default function DoctorConsultationsPage() {
  const router = useRouter();
  const { data: bookings = [], isLoading } = useUserBookings(true);

  const [statusTab, setStatusTab] = useState<StatusTab>('ALL');
  const [modeFilter, setModeFilter] = useState<ModeFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBooking, setSelectedBooking] = useState<any | null>(null);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const { data: chatMessages = [] } = useConsultationMessages(
    selectedBooking?.consultation?.id,
    Boolean(selectedBooking?.consultation?.id),
  );

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !Array.isArray(bookings) || bookings.length === 0) return;
    const targetId = new URLSearchParams(window.location.search).get('booking');
    if (targetId) {
      const matched = bookings.find((b: any) => b.id === targetId);
      if (matched) setSelectedBooking(matched);
    }
  }, [bookings]);

  const counts = useMemo(() => {
    let upcoming = 0;
    let completed = 0;
    let noAttendance = 0;
    let cancelled = 0;
    for (const b of bookings) {
      const eff = b.effective_status || b.status;
      if (['PENDING', 'IN_QUEUE', 'CONFIRMED'].includes(eff)) upcoming += 1;
      else if (eff === 'COMPLETED') completed += 1;
      else if (eff === 'NO_ATTENDANCE') noAttendance += 1;
      else if (eff === 'CANCELLED' || eff === 'REDIRECTED') cancelled += 1;
    }
    return { total: bookings.length, upcoming, completed, noAttendance, cancelled };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b: any) => {
      const eff = b.effective_status || b.status;
      if (statusTab === 'UPCOMING' && !['PENDING', 'IN_QUEUE', 'CONFIRMED'].includes(eff)) {
        return false;
      }
      if (statusTab === 'COMPLETED' && eff !== 'COMPLETED') return false;
      if (statusTab === 'NO_ATTENDANCE' && eff !== 'NO_ATTENDANCE') return false;
      if (statusTab === 'CANCELLED' && eff !== 'CANCELLED' && eff !== 'REDIRECTED') return false;

      const isInstant = b.booking_type === 'INSTANT_QUEUE';
      if (modeFilter === 'INSTANT' && !isInstant) return false;
      if (modeFilter === 'SCHEDULED' && isInstant) return false;

      if (!q) return true;
      const hay = [
        b.id,
        b.booking_type,
        eff,
        b.patient?.name,
        b.patient?.public_id,
        b.consultation?.notes?.chief_complaint,
        b.consultation?.notes?.assessment,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [bookings, modeFilter, searchQuery, statusTab]);

  const handleDownloadRx = async (rxId: string) => {
    setPdfNotice(null);
    const res = await authorizedApiFetch(
      `/api/v1/clinical-docs/prescriptions/${encodeURIComponent(rxId)}/download`,
    );
    if (res.ok && res.data?.download_url) {
      const url = res.data.download_url.startsWith('http')
        ? res.data.download_url
        : `${getApiBaseUrl()}${res.data.download_url}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      setPdfNotice('Prescription PDF is unavailable right now.');
    }
  };

  return (
    <div className="w-full space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal">
            All Consultations &amp; Encounters
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            Complete clinical reference for all scheduled calendar consultations and Instant Queue encounters assigned to you.
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-5 border border-[#efeeeb] space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4865ff]">
            Upcoming
          </span>
          <div className="font-serif text-3xl text-[#080331]">{counts.upcoming}</div>
          <p className="text-[11px] text-[#747679]">Confirmed &amp; active visits</p>
        </div>
        <div className="bg-white rounded-xl p-5 border border-[#efeeeb] space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0f3e17]">
            Completed
          </span>
          <div className="font-serif text-3xl text-[#080331]">{counts.completed}</div>
          <p className="text-[11px] text-[#747679]">Signed SOAP &amp; E-Rx records</p>
        </div>
        <div className="bg-white rounded-xl p-5 border border-[#efeeeb] space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#c2410c]">
            No Attendance
          </span>
          <div className="font-serif text-3xl text-[#080331]">{counts.noAttendance}</div>
          <p className="text-[11px] text-[#747679]">Closed past +1h grace window</p>
        </div>
        <div className="bg-white rounded-xl p-5 border border-[#efeeeb] space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#747679]">
            Total Encounters
          </span>
          <div className="font-serif text-3xl text-[#080331]">{counts.total}</div>
          <p className="text-[11px] text-[#747679]">Scheduled + Instant Queue</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-2xl border border-neutral-200">
            {(
              [
                { id: 'ALL', label: `All (${counts.total})` },
                { id: 'UPCOMING', label: `Upcoming (${counts.upcoming})` },
                { id: 'COMPLETED', label: `Completed (${counts.completed})` },
                { id: 'NO_ATTENDANCE', label: `No Attendance (${counts.noAttendance})` },
                { id: 'CANCELLED', label: `Cancelled (${counts.cancelled})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setStatusTab(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                  statusTab === t.id
                    ? 'bg-[#0a3922] text-white'
                    : 'text-[#747679] hover:text-[#080331]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-neutral-200 bg-white p-1 text-xs">
              {(
                [
                  { id: 'ALL', label: 'All Modes' },
                  { id: 'SCHEDULED', label: 'Scheduled' },
                  { id: 'INSTANT', label: 'Instant Queue' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setModeFilter(m.id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                    modeFilter === m.id ? 'bg-[#ebf0f8] text-[#4865ff]' : 'text-[#747679]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="relative sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#747679] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search patient, PAT ID, or notes..."
                className="w-full text-xs border border-neutral-200 rounded-xl pl-9 pr-3 py-2.5 bg-white focus:outline-none focus:border-[#0a3922]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Consultations List */}
      {isLoading ? (
        <WarmSkeleton variant="cards" count={3} />
      ) : filteredBookings.length === 0 ? (
        <EmptyStateCard
          icon={<Stethoscope className="w-6 h-6" />}
          title="No consultations match these filters"
          description="Claim a patient from the Instant Lobby Queue or wait for scheduled patient appointments."
          actionLabel="Open Clinician Queue"
          actionHref="/dashboard"
        />
      ) : (
        <div className="space-y-3">
          {filteredBookings.map((b: any) => {
            const eff = b.effective_status || b.status;
            const isInstant = b.booking_type === 'INSTANT_QUEUE';
            const isNoAttendance = eff === 'NO_ATTENDANCE';
            const isCompleted = eff === 'COMPLETED';
            const isCancelled = eff === 'CANCELLED' || eff === 'REDIRECTED';
            const startIso = b.slot?.start_time;
            const startMs = startIso ? new Date(startIso).getTime() : null;
            const isFutureLocked = Boolean(
              !isInstant &&
                !isCompleted &&
                !isCancelled &&
                !isNoAttendance &&
                startMs &&
                nowMs < startMs,
            );
            const notes = b.consultation?.notes;
            const rxCount = Array.isArray(b.consultation?.prescriptions)
              ? b.consultation.prescriptions.length
              : 0;

            return (
              <div
                key={b.id}
                className="bg-white rounded-xl p-5 sm:p-6 border border-[#efeeeb] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        isCompleted
                          ? 'bg-[#e1f4df] text-[#0f3e17]'
                          : isNoAttendance
                          ? 'bg-[#fff7ed] text-[#c2410c]'
                          : isCancelled
                          ? 'bg-[#ffede8] text-[#c93b18]'
                          : 'bg-[#ebf0f8] text-[#4865ff]'
                      }`}
                    >
                      {isNoAttendance ? 'NO ATTENDANCE' : eff}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-[#f8f3eb] px-2.5 py-0.5 rounded-full text-[#080331]">
                      {isInstant ? (
                        <>
                          <PhoneCall className="w-3 h-3 text-[#ff643b]" />
                          <span>Instant Consultation</span>
                        </>
                      ) : (
                        <>
                          <Calendar className="w-3 h-3 text-[#4865ff]" />
                          <span>{b.booking_type}</span>
                        </>
                      )}
                    </span>
                    <span className="font-mono text-[11px] text-[#747679]">
                      #{String(b.id).slice(0, 8).toUpperCase()}
                    </span>
                  </div>

                  <strong className="text-base text-[#080331] block">
                    {b.patient?.name || 'Patient'}{' '}
                    <span className="font-mono text-xs text-[#4865ff]">
                      ({b.patient?.public_id || 'PAT'})
                    </span>
                  </strong>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#747679]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {startIso
                        ? `Scheduled: ${new Date(startIso).toLocaleString()}`
                        : `Created: ${new Date(b.created_at).toLocaleString()}`}
                    </span>
                    {rxCount > 0 && (
                      <span className="text-[#0f3e17] font-semibold">
                        {rxCount} E-Rx Issued
                      </span>
                    )}
                    {notes?.chief_complaint && (
                      <span className="truncate max-w-md">
                        Complaint: {notes.chief_complaint}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedBooking(b)}
                    className="px-4 py-2 rounded-full border border-neutral-200 bg-white text-xs font-semibold text-[#080331] hover:bg-[#f8f3eb]"
                  >
                    View Details
                  </button>

                  {!isCancelled && !isNoAttendance && (
                    isFutureLocked && startIso ? (
                      <span className="px-4 py-2 rounded-full bg-neutral-200 text-[#5a5c63] text-xs font-semibold inline-flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5" />
                        <span>
                          Locked until{' '}
                          {new Date(startIso).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          router.push(
                            `/consultation/${encodeURIComponent(b.consultation?.id || b.id)}`,
                          )
                        }
                        className="px-4 py-2 rounded-full bg-[#ebf0f8] text-[#4865ff] text-xs font-semibold hover:bg-[#dbe6f7]"
                      >
                        {isCompleted ? 'Review Encounter EHR →' : 'Open Encounter EHR →'}
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detailed Consultation Reference Modal */}
      {selectedBooking && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="doctor-consult-detail-title"
        >
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col border border-[#efeeeb] shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-100 flex items-start justify-between gap-3 bg-[#f8f3eb]/60">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#ebf0f8] text-[#4865ff]">
                  {selectedBooking.effective_status || selectedBooking.status} •{' '}
                  {selectedBooking.booking_type}
                </span>
                <h2
                  id="doctor-consult-detail-title"
                  className="font-serif text-2xl text-[#080331] mt-1"
                >
                  {selectedBooking.patient?.name || 'Patient'} (
                  {selectedBooking.patient?.public_id || 'PAT'})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="p-2 rounded-full text-[#747679] hover:bg-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {pdfNotice && (
                <div className="p-3 rounded-xl bg-[#ffede8] border border-[#ff643b]/40 text-[#c93b18]">
                  {pdfNotice}
                </div>
              )}

              {selectedBooking.no_attendance_resolution && (
                <div className="p-4 rounded-xl bg-[#fff7ed] border border-[#fdba74] space-y-1 text-[#7c2d12]">
                  <strong className="uppercase tracking-wider text-[11px] block">
                    Past • No Attendance (+1h Grace Expired)
                  </strong>
                  <p>
                    Fault: <strong>{selectedBooking.no_attendance_resolution.fault}</strong>
                  </p>
                  <div className="flex flex-wrap gap-4 font-mono text-[11px]">
                    {Number(selectedBooking.no_attendance_resolution.doctor_penalty_ngn || 0) >
                      0 && (
                      <span>
                        Clinician 8% Penalty: ₦
                        {Number(
                          selectedBooking.no_attendance_resolution.doctor_penalty_ngn,
                        ).toLocaleString()}
                      </span>
                    )}
                    {Number(
                      selectedBooking.no_attendance_resolution.doctor_bonus_percent_awarded || 0,
                    ) > 0 && (
                      <span className="text-[#0f3e17] font-semibold">
                        +2% Next Consultation Commission Reduction Earned
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#f8f3eb]/65 border border-[#efeeeb] space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold uppercase text-[11px] text-[#080331]">
                    <User className="w-3.5 h-3.5 text-[#0a3922]" />
                    <span>Patient Profile Snapshot</span>
                  </div>
                  <p>
                    <strong>Blood / Genotype:</strong>{' '}
                    {selectedBooking.patient?.patient_profile?.blood_group || '—'} /{' '}
                    {selectedBooking.patient?.patient_profile?.genotype || '—'}
                  </p>
                  <p>
                    <strong>Location:</strong>{' '}
                    {selectedBooking.patient?.location_city || '—'},{' '}
                    {selectedBooking.patient?.location_state || '—'}
                  </p>
                  <p>
                    <strong>Payment Status:</strong> {selectedBooking.payment_status}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#f8f3eb]/65 border border-[#efeeeb] space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold uppercase text-[11px] text-[#080331]">
                    <Calendar className="w-3.5 h-3.5 text-[#4865ff]" />
                    <span>Timing &amp; Session Log</span>
                  </div>
                  <p>
                    <strong>Scheduled Window:</strong>{' '}
                    {selectedBooking.slot?.start_time
                      ? new Date(selectedBooking.slot.start_time).toLocaleString()
                      : 'Instant Queue'}
                  </p>
                  <p>
                    <strong>Started:</strong>{' '}
                    {selectedBooking.consultation?.start_time
                      ? new Date(selectedBooking.consultation.start_time).toLocaleString()
                      : 'Not yet started'}
                  </p>
                  <p>
                    <strong>Completed:</strong>{' '}
                    {selectedBooking.consultation?.end_time
                      ? new Date(selectedBooking.consultation.end_time).toLocaleString()
                      : '—'}
                  </p>
                </div>
              </div>

              {/* SOAP Clinical Notes */}
              <div className="p-5 rounded-xl border border-[#efeeeb] space-y-3">
                <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-[#080331]">
                  <FileText className="w-4 h-4 text-[#0a3922]" />
                  <span>Structured SOAP Encounter Notes</span>
                </div>
                {selectedBooking.consultation?.notes ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-[#f8f3eb]/55">
                      <span className="text-[10px] font-semibold uppercase text-[#747679] block">
                        Chief Complaint
                      </span>
                      <p className="text-[#080331] mt-1">
                        {selectedBooking.consultation.notes.chief_complaint || '—'}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-[#f8f3eb]/55">
                      <span className="text-[10px] font-semibold uppercase text-[#747679] block">
                        History of Present Illness
                      </span>
                      <p className="text-[#080331] mt-1">
                        {selectedBooking.consultation.notes.history_of_present_illness || '—'}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-[#f8f3eb]/55">
                      <span className="text-[10px] font-semibold uppercase text-[#747679] block">
                        Assessment
                      </span>
                      <p className="text-[#080331] mt-1">
                        {selectedBooking.consultation.notes.assessment || '—'}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-[#f8f3eb]/55">
                      <span className="text-[10px] font-semibold uppercase text-[#747679] block">
                        Plan
                      </span>
                      <p className="text-[#080331] mt-1">
                        {selectedBooking.consultation.notes.plan || '—'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-[#747679]">No clinical SOAP notes saved yet.</p>
                )}

                {(selectedBooking.consultation?.referral_note ||
                  selectedBooking.consultation?.lab_requests) && (
                  <div className="p-3 rounded-lg bg-[#ebf0f8]/60 border border-[#4865ff]/20 space-y-1">
                    {selectedBooking.consultation.referral_note && (
                      <p>
                        <strong>Referral Note:</strong> {selectedBooking.consultation.referral_note}
                      </p>
                    )}
                    {selectedBooking.consultation.lab_requests && (
                      <p>
                        <strong>Lab / Imaging Orders:</strong>{' '}
                        {typeof selectedBooking.consultation.lab_requests === 'string'
                          ? selectedBooking.consultation.lab_requests
                          : JSON.stringify(selectedBooking.consultation.lab_requests)}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Issued Prescriptions */}
              <div className="p-5 rounded-xl border border-[#efeeeb] space-y-3">
                <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-[#080331]">
                  <Pill className="w-4 h-4 text-[#ff643b]" />
                  <span>
                    Signed E-Prescriptions (
                    {selectedBooking.consultation?.prescriptions?.length || 0})
                  </span>
                </div>
                {!selectedBooking.consultation?.prescriptions?.length ? (
                  <p className="text-[#747679]">No e-prescriptions issued for this encounter.</p>
                ) : (
                  <div className="space-y-2.5">
                    {selectedBooking.consultation.prescriptions.map((rx: any) => (
                      <div
                        key={rx.id}
                        className="p-3.5 rounded-xl bg-[#f8f3eb]/55 border border-[#efeeeb] space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-[#080331]">
                            RX-{String(rx.id).slice(0, 8).toUpperCase()}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleDownloadRx(rx.id)}
                            className="px-3 py-1 rounded-full bg-[#0a3922] text-white text-[11px] font-semibold inline-flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" />
                            <span>PDF</span>
                          </button>
                        </div>
                        {(Array.isArray(rx.items) ? rx.items : []).map((it: any, i: number) => (
                          <div
                            key={i}
                            className="p-2 rounded-lg bg-white border border-neutral-200 flex justify-between"
                          >
                            <strong>{it.drug_name}</strong>
                            <span>
                              {it.dosage} • {it.frequency} • {it.duration}
                            </span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Attachments & Chat Transcript */}
              {(selectedBooking.consultation?.uploaded_images?.length > 0 ||
                chatMessages.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedBooking.consultation?.uploaded_images?.length > 0 && (
                    <div className="p-4 rounded-xl border border-[#efeeeb] space-y-2">
                      <strong className="uppercase tracking-wider text-[11px] block">
                        Attachments ({selectedBooking.consultation.uploaded_images.length})
                      </strong>
                      <div className="flex flex-wrap gap-2">
                        {selectedBooking.consultation.uploaded_images.map(
                          (u: string, idx: number) => (
                            <a
                              key={idx}
                              href={u}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3 py-1 rounded-full bg-[#ebf0f8] text-[#4865ff] font-semibold inline-flex items-center gap-1"
                            >
                              <span>File #{idx + 1}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ),
                        )}
                      </div>
                    </div>
                  )}

                  {chatMessages.length > 0 && (
                    <div className="p-4 rounded-xl border border-[#efeeeb] space-y-2">
                      <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px]">
                        <MessageSquare className="w-3.5 h-3.5 text-[#4865ff]" />
                        <span>Consultation Chat Log ({chatMessages.length})</span>
                      </div>
                      <div className="max-h-32 overflow-y-auto space-y-1.5">
                        {chatMessages.map((m) => (
                          <div key={m.id} className="p-2 rounded bg-[#f8f3eb]/60">
                            <strong>{m.sender_name || m.sender_role}: </strong>
                            <span>{m.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-neutral-100 bg-[#f8f3eb]/35 flex justify-end gap-2">
              {selectedBooking.effective_status !== 'NO_ATTENDANCE' &&
                selectedBooking.effective_status !== 'CANCELLED' &&
                !(
                  selectedBooking.booking_type !== 'INSTANT_QUEUE' &&
                  selectedBooking.effective_status !== 'COMPLETED' &&
                  selectedBooking.slot?.start_time &&
                  nowMs < new Date(selectedBooking.slot.start_time).getTime()
                ) && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedBooking.consultation?.id || selectedBooking.id;
                      setSelectedBooking(null);
                      router.push(`/consultation/${encodeURIComponent(target)}`);
                    }}
                    className="px-5 py-2 rounded-full bg-[#0a3922] text-white text-xs font-semibold"
                  >
                    Open Encounter EHR
                  </button>
                )}
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="px-4 py-2 rounded-full border border-neutral-200 bg-white text-xs font-semibold text-[#080331]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
