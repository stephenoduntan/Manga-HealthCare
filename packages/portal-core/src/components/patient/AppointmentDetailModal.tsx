'use client';

import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Lock,
  MessageSquare,
  Pill,
  Stethoscope,
  Star,
  X,
} from 'lucide-react';
import { authorizedApiFetch, getApiBaseUrl, getAuthSession } from '@manga/portal-core/lib/api-client';
import { useConsultationMessages } from '@manga/portal-core/hooks/use-portal-queries';

export interface AppointmentDetailModalProps {
  booking: any | null;
  onClose: () => void;
  onJoinRoom?: (targetId: string) => void;
  onReschedule?: (booking: any) => void;
  onCancel?: (booking: any) => void;
  onRated?: () => void;
}

export function AppointmentDetailModal({
  booking,
  onClose,
  onJoinRoom,
  onReschedule,
  onCancel,
  onRated,
}: AppointmentDetailModalProps) {
  const consultation = booking?.consultation;
  const { data: chatMessages = [] } = useConsultationMessages(
    consultation?.id,
    Boolean(booking && consultation?.id),
  );

  const [selectedRating, setSelectedRating] = useState<number>(consultation?.rating || 5);
  const [feedbackNote, setFeedbackNote] = useState<string>(consultation?.feedback || '');
  const [submittingRating, setSubmittingRating] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  useEffect(() => {
    setSelectedRating(consultation?.rating || 5);
    setFeedbackNote(consultation?.feedback || '');
    setActionNotice(null);
  }, [booking?.id, consultation?.rating, consultation?.feedback]);

  if (!booking) return null;

  const notes = consultation?.notes || {};
  const effectiveStatus = booking.effective_status || booking.status;
  const isNoAttendance = effectiveStatus === 'NO_ATTENDANCE';
  const noAttResolution = booking.no_attendance_resolution || notes?.no_attendance_resolution || null;
  const isInstant = booking.booking_type === 'INSTANT_QUEUE';
  const isUpcoming = ['PENDING', 'IN_QUEUE', 'CONFIRMED'].includes(effectiveStatus);
  const isCompleted = effectiveStatus === 'COMPLETED';
  const isCancelled = effectiveStatus === 'CANCELLED' || effectiveStatus === 'REDIRECTED' || isNoAttendance;
  const startIso = booking.slot?.start_time || booking.scheduled_at;
  const startMs = startIso ? new Date(startIso).getTime() : null;
  const isTimeLocked = Boolean(!isInstant && startMs && Date.now() < startMs);
  const prescriptions: any[] = Array.isArray(consultation?.prescriptions)
    ? consultation.prescriptions
    : [];
  const uploadedImages: string[] = Array.isArray(consultation?.uploaded_images)
    ? consultation.uploaded_images
    : [];
  const latestPayment = Array.isArray(booking.payments) ? booking.payments[0] : null;
  const labRequests = consultation?.lab_requests;

  const handleDownloadRx = async (rxId: string) => {
    const res = await authorizedApiFetch(
      `/api/v1/clinical-docs/prescriptions/${encodeURIComponent(rxId)}/download`,
    );
    if (res.ok && res.data?.download_url) {
      const rawUrl = String(res.data.download_url);
      if (/^https?:\/\//i.test(rawUrl) && !rawUrl.startsWith(getApiBaseUrl())) {
        window.open(rawUrl, '_blank', 'noopener,noreferrer');
        return;
      }
      const fullUrl = rawUrl.startsWith('http') ? rawUrl : `${getApiBaseUrl()}${rawUrl}`;
      const token = getAuthSession()?.access_token;
      const pdfRes = await fetch(fullUrl, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (pdfRes.ok) {
        const blob = await pdfRes.blob();
        const blobUrl = URL.createObjectURL(blob);
        window.open(blobUrl, '_blank', 'noopener,noreferrer');
        setTimeout(() => URL.revokeObjectURL(blobUrl), 30_000);
      } else {
        setActionNotice('Unable to download signed prescription PDF right now.');
      }
    } else {
      setActionNotice('Signed prescription PDF is not available yet.');
    }
  };

  const handleSubmitRating = async () => {
    if (!consultation?.id) return;
    setSubmittingRating(true);
    const res = await authorizedApiFetch(
      `/api/v1/patients/consultations/${encodeURIComponent(consultation.id)}/rate`,
      {
        method: 'POST',
        body: JSON.stringify({ rating: selectedRating, feedback: feedbackNote }),
      },
    );
    setSubmittingRating(false);
    if (res.ok) {
      setActionNotice(`Rating (${selectedRating}/5) saved for this consultation.`);
      onRated?.();
    } else {
      setActionNotice(res.errorMessage || 'Could not save rating right now.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="appointment-detail-title"
    >
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col border border-[#efeeeb] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-100 flex items-start justify-between gap-3 bg-[#f8f3eb]/60">
          <div>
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
                {isNoAttendance ? 'NO ATTENDANCE' : effectiveStatus}
              </span>
              <span className="font-mono text-[11px] text-[#747679]">
                Booking #{String(booking.id).slice(0, 8).toUpperCase()}
              </span>
              {booking.is_followup && (
                <span className="text-[10px] font-semibold bg-white border border-neutral-200 px-2 py-0.5 rounded-full text-[#0a3922]">
                  14-Day Follow-Up
                </span>
              )}
            </div>
            <h2 id="appointment-detail-title" className="font-serif text-2xl text-[#080331] mt-1">
              {booking.doctor?.name
                ? `Consultation with ${booking.doctor.name}`
                : 'Instant Queue Medical Consultation'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close appointment details"
            className="p-2 rounded-full text-[#747679] hover:bg-white hover:text-[#080331]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs">
          {actionNotice && (
            <div className="p-3 rounded-xl bg-[#e1f4df] border border-[#b1dbb8] text-[#0f3e17] font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#31ce01]" />
              <span>{actionNotice}</span>
            </div>
          )}

          {isNoAttendance && noAttResolution && (
            <div className="p-4 rounded-xl bg-[#fff7ed] border border-[#fdba74] space-y-1.5 text-xs text-[#7c2d12]">
              <strong className="uppercase tracking-wider text-[11px] block">
                Past • No Attendance (+1 Hour Grace Period Expired)
              </strong>
              <p>
                {noAttResolution.fault === 'DOCTOR_DEFAULT'
                  ? 'The assigned clinician did not join within 1 hour after the scheduled consultation window.'
                  : noAttResolution.fault === 'PATIENT_DEFAULT'
                  ? 'Patient did not join within 1 hour after the scheduled consultation window.'
                  : 'Neither participant joined within 1 hour after the scheduled consultation window.'}
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] pt-1">
                {Number(noAttResolution.refund_amount_ngn || 0) > 0 && (
                  <span>
                    Auto Refund: ₦{Number(noAttResolution.refund_amount_ngn).toLocaleString()}
                  </span>
                )}
                {Number(noAttResolution.patient_penalty_ngn || 0) > 0 && (
                  <span>
                    5% Penalty Deducted: ₦
                    {Number(noAttResolution.patient_penalty_ngn).toLocaleString()}
                  </span>
                )}
                {Number(noAttResolution.patient_discount_percent_awarded || 0) > 0 && (
                  <span className="text-[#0f3e17] font-semibold">
                    +5% Next Consultation Discount Credited
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Core Appointment & Clinician Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#f8f3eb]/65 border border-[#efeeeb] space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#080331]">
                <Calendar className="w-3.5 h-3.5 text-[#0a3922]" />
                <span>Schedule &amp; Payment</span>
              </div>
              <div className="space-y-1 text-[#222326]">
                <p>
                  <strong>Type:</strong>{' '}
                  {isInstant
                    ? 'Instant Lobby Queue'
                    : booking.booking_type === 'THERAPY_MANDATORY_SLOT'
                    ? 'Mental Health / Therapy Session'
                    : 'Scheduled Calendar Consultation'}
                </p>
                <p>
                  <strong>Scheduled Window:</strong>{' '}
                  {startIso
                    ? `${new Date(startIso).toLocaleString()}${
                        booking.slot?.end_time
                          ? ` – ${new Date(booking.slot.end_time).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}`
                          : ''
                      }`
                    : `Queued on ${new Date(booking.created_at).toLocaleString()}`}
                </p>
                {consultation?.start_time && (
                  <p>
                    <strong>Session Duration:</strong>{' '}
                    {new Date(consultation.start_time).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    {consultation.end_time
                      ? ` – ${new Date(consultation.end_time).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`
                      : ' (In progress)'}
                  </p>
                )}
                <p>
                  <strong>Payment:</strong> {booking.payment_status}
                  {latestPayment?.amount ? ` • ₦${Number(latestPayment.amount).toLocaleString()}` : ''}
                  {/* {latestPayment?.provider_reference ? ` (${latestPayment.provider_reference})` : ''} */}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#f8f3eb]/65 border border-[#efeeeb] space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#080331]">
                <Stethoscope className="w-3.5 h-3.5 text-[#4865ff]" />
                <span>Attending Clinician</span>
              </div>
              {booking.doctor ? (
                <div className="space-y-1 text-[#222326]">
                  <p>
                    <strong>Name:</strong> {booking.doctor.name} ({booking.doctor.public_id || 'DOC'})
                  </p>
                  <p>
                    <strong>Specialty:</strong>{' '}
                    {booking.doctor.doctor_profile?.specialty || 'General Practitioner'}
                  </p>
                  {booking.doctor.doctor_profile?.mdcn_license_number && (
                    <p>
                      <strong>License / Folio:</strong>{' '}
                      <span className="font-mono">
                        {booking.doctor.doctor_profile.mdcn_license_number}
                      </span>
                    </p>
                  )}
                  {booking.doctor.doctor_profile?.medical_degree_details && (
                    <p>
                      <strong>Qualifications:</strong>{' '}
                      {booking.doctor.doctor_profile.medical_degree_details}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-[#747679]">
                  Awaiting assignment from the next available verified clinician in the instant queue.
                </p>
              )}
            </div>
          </div>

          {/* Doctor's SOAP Notes & Report */}
          <div className="p-5 rounded-xl border border-[#efeeeb] bg-white space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#080331]">
              <FileText className="w-4 h-4 text-[#0a3922]" />
              <span>Doctor&apos;s Clinical Notes &amp; Assessment</span>
            </div>

            {!notes.chief_complaint &&
            !notes.history_of_present_illness &&
            !notes.assessment &&
            !notes.plan ? (
              <p className="text-[#747679]">
                {isCompleted
                  ? 'No structured SOAP notes were recorded on this encounter.'
                  : 'Clinical SOAP notes will appear here after your doctor completes the encounter.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-[#f8f3eb]/55">
                  <span className="text-[10px] font-semibold uppercase text-[#747679] block">
                    Chief Complaint
                  </span>
                  <p className="text-[#080331] mt-1">{notes.chief_complaint || '—'}</p>
                </div>
                <div className="p-3 rounded-lg bg-[#f8f3eb]/55">
                  <span className="text-[10px] font-semibold uppercase text-[#747679] block">
                    History of Present Illness
                  </span>
                  <p className="text-[#080331] mt-1">
                    {notes.history_of_present_illness || '—'}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-[#f8f3eb]/55">
                  <span className="text-[10px] font-semibold uppercase text-[#747679] block">
                    Clinical Assessment / Diagnosis
                  </span>
                  <p className="text-[#080331] mt-1">{notes.assessment || '—'}</p>
                </div>
                <div className="p-3 rounded-lg bg-[#f8f3eb]/55">
                  <span className="text-[10px] font-semibold uppercase text-[#747679] block">
                    Treatment &amp; Follow-Up Plan
                  </span>
                  <p className="text-[#080331] mt-1">{notes.plan || '—'}</p>
                </div>
              </div>
            )}

            {(consultation?.referral_note || labRequests) && (
              <div className="p-3.5 rounded-lg bg-[#ebf0f8]/70 border border-[#4865ff]/25 space-y-1.5">
                <strong className="text-[11px] uppercase tracking-wider text-[#4865ff] block">
                  Referrals &amp; Diagnostic Lab Orders
                </strong>
                {consultation?.referral_note && (
                  <p className="text-[#080331]">
                    <strong>Referral Note:</strong> {consultation.referral_note}
                  </p>
                )}
                {labRequests && (
                  <div className="text-[#080331] space-y-1">
                    <strong>Diagnostic Requests:</strong>{' '}
                    {typeof labRequests === 'string' ? (
                      <span>{labRequests}</span>
                    ) : Array.isArray(labRequests) ? (
                      <span>{labRequests.map((x: any) => (typeof x === 'string' ? x : x.test_name)).filter(Boolean).join(', ')}</span>
                    ) : (
                      <span>
                        {Array.isArray(labRequests.tests)
                          ? labRequests.tests.join(', ')
                          : typeof labRequests.requested_tests === 'string'
                          ? labRequests.requested_tests
                          : 'Diagnostic orders attached'}
                      </span>
                    )}
                    {Array.isArray(labRequests?.uploaded_results) && labRequests.uploaded_results.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1.5">
                        {labRequests.uploaded_results.map((r: any, idx: number) => (
                          <a
                            key={r.id || idx}
                            href={r.result_url?.startsWith('http') ? r.result_url : `${getApiBaseUrl()}${r.result_url || ''}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-[#4865ff] text-[11px] font-semibold border border-[#4865ff]/25"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>{r.test_name || r.file_name || `Result #${idx + 1}`}</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Signed E-Prescriptions */}
          <div className="p-5 rounded-xl border border-[#efeeeb] bg-white space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#080331]">
              <Pill className="w-4 h-4 text-[#ff643b]" />
              <span>Signed E-Prescriptions ({prescriptions.length})</span>
            </div>

            {prescriptions.length === 0 ? (
              <p className="text-[#747679]">No e-prescriptions attached to this consultation.</p>
            ) : (
              <div className="space-y-3">
                {prescriptions.map((rx: any) => (
                  <div
                    key={rx.id}
                    className="p-4 rounded-xl bg-[#f8f3eb]/60 border border-[#efeeeb] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#080331]">
                          RX-{String(rx.id).slice(0, 8).toUpperCase()}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#e1f4df] text-[#0f3e17]">
                          {rx.is_fulfilled ? 'Dispensed by Partner' : 'Active E-Rx'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDownloadRx(rx.id)}
                        className="px-3.5 py-1.5 rounded-full bg-[#0a3922] text-white text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" />
                        <span>Download Signed PDF</span>
                      </button>
                    </div>
                    <div className="space-y-1">
                      {(Array.isArray(rx.items) ? rx.items : []).map((it: any, idx: number) => (
                        <div
                          key={idx}
                          className="p-2 rounded-lg bg-white border border-neutral-200 flex flex-wrap justify-between gap-2"
                        >
                          <strong className="text-[#080331]">{it.drug_name}</strong>
                          <span className="text-[#5a5c63]">
                            {it.dosage} • {it.frequency} • {it.duration}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Attachments & Consultation Chat History */}
          {(uploadedImages.length > 0 || chatMessages.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {uploadedImages.length > 0 && (
                <div className="p-4 rounded-xl border border-[#efeeeb] space-y-2">
                  <strong className="text-[11px] uppercase tracking-wider text-[#080331] block">
                    Clinical Attachments ({uploadedImages.length})
                  </strong>
                  <div className="flex flex-wrap gap-2">
                    {uploadedImages.map((url, idx) => (
                      <a
                        key={idx}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-full bg-[#ebf0f8] text-[#4865ff] font-semibold inline-flex items-center gap-1"
                      >
                        <span>Attachment #{idx + 1}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {chatMessages.length > 0 && (
                <div className="p-4 rounded-xl border border-[#efeeeb] space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-bold text-[#080331]">
                    <MessageSquare className="w-3.5 h-3.5 text-[#4865ff]" />
                    <span>Session Chat Log ({chatMessages.length})</span>
                  </div>
                  <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                    {chatMessages.map((m) => (
                      <div key={m.id} className="p-2 rounded-lg bg-[#f8f3eb]/60">
                        <strong className="text-[10px] text-[#080331]">
                          {m.sender_name || m.sender_role}:{' '}
                        </strong>
                        <span className="text-[#222326]">{m.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Post-Consultation Rating */}
          {isCompleted && consultation?.id && (
            <div className="p-4 rounded-xl bg-[#f8f3eb]/65 border border-[#efeeeb] space-y-3">
              <div className="flex items-center justify-between">
                <strong className="text-xs text-[#080331]">
                  {consultation.rating
                    ? `Your Consultation Rating: ${consultation.rating}/5`
                    : 'Rate This Consultation'}
                </strong>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setSelectedRating(n)}
                      className={`px-2.5 py-1 rounded-lg border font-mono font-bold ${
                        selectedRating >= n
                          ? 'bg-[#ffca00] border-[#ffca00] text-[#080331]'
                          : 'bg-white border-neutral-200 text-[#747679]'
                      }`}
                    >
                      <Star className="w-3 h-3 inline mr-0.5" />
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={feedbackNote}
                  onChange={(e) => setFeedbackNote(e.target.value)}
                  placeholder="Optional clinical feedback..."
                  className="flex-1 border border-neutral-200 rounded-xl px-3 py-2 bg-white"
                />
                <button
                  type="button"
                  disabled={submittingRating}
                  onClick={() => void handleSubmitRating()}
                  className="px-4 py-2 rounded-full bg-[#ff643b] text-white font-semibold"
                >
                  {submittingRating ? 'Saving...' : 'Save Rating'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-neutral-100 bg-[#f8f3eb]/35 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {isUpcoming && !isInstant && onReschedule && (
              <button
                type="button"
                onClick={() => onReschedule(booking)}
                className="px-4 py-2 rounded-full border border-neutral-300 bg-white text-xs font-semibold text-[#080331] hover:bg-[#f8f3eb]"
              >
                Reschedule
              </button>
            )}
            {isUpcoming && onCancel && (
              <button
                type="button"
                onClick={() => onCancel(booking)}
                className="px-4 py-2 rounded-full border border-[#ff643b]/40 bg-[#ffede8] text-xs font-semibold text-[#c93b18]"
              >
                Cancel Appointment
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {isUpcoming && onJoinRoom && (
              isTimeLocked && startIso ? (
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-neutral-200 text-[#5a5c63] text-xs font-semibold">
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    Opens{' '}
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
                  onClick={() => onJoinRoom(consultation?.id || booking.id)}
                  className="px-5 py-2 rounded-full bg-[#ff643b] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Enter Consultation Room</span>
                </button>
              )
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-neutral-200 bg-white text-xs font-semibold text-[#080331]"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
