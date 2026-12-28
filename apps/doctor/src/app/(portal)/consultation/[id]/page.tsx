'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  StructuredSOAPForm,
  EPrescriptionBuilder,
  WarmSkeleton,
  EmptyStateCard,
  type SOAPData,
  type PrescriptionItem,
} from '@manga/design-system';
import {
  Video,
  Mic,
  MicOff,
  Video as VideoIcon,
  VideoOff,
  PhoneOff,
  Send,
  AlertTriangle,
  ShieldAlert,
  Image as ImageIcon,
  CheckCircle2,
  HeartPulse,
  ArrowLeft,
  ExternalLink,
  Lock,
  Calendar,
} from 'lucide-react';
import { authorizedApiFetch, getApiBaseUrl, getAuthSession } from '@manga/portal-core/lib/api-client';
import { useConsultationDetail, useDoctorProfile } from '@manga/portal-core/hooks/use-portal-queries';
import { useConsultationRealtime } from '@manga/portal-core/hooks/use-consultation-realtime';
import { ConsultationClosingAlert } from '@manga/portal-core/components/ConsultationClosingAlert';

export default function DoctorConsultationWorkspace() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const encounterId = (params?.id as string) || '';

  const session = getAuthSession();
  const { data: consultation, isLoading: loadingConsult, error: consultError } =
    useConsultationDetail(encounterId);
  const { data: doctorProfile } = useDoctorProfile();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [roomLockMessage, setRoomLockMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);

  const scheduledStartIso = consultation?.booking?.slot?.start_time || null;
  const scheduledStartMs = scheduledStartIso ? new Date(scheduledStartIso).getTime() : null;
  const scheduledEndMs = consultation?.booking?.slot?.end_time
    ? new Date(consultation.booking.slot.end_time).getTime()
    : scheduledStartMs
    ? scheduledStartMs +
      (consultation?.booking?.booking_type === 'THERAPY_MANDATORY_SLOT' ? 45 : 30) * 60_000
    : null;
  const graceDeadlineMs = scheduledEndMs ? scheduledEndMs + 60 * 60_000 : null;
  const isScheduledBooking =
    Boolean(consultation?.booking?.booking_type) &&
    consultation.booking.booking_type !== 'INSTANT_QUEUE';
  const isTimeLocked = Boolean(
    isScheduledBooking && scheduledStartMs && Number.isFinite(scheduledStartMs) && nowMs < scheduledStartMs,
  );
  const attState = consultation?.notes?._attendance || {};
  const isGraceExpired = Boolean(
    isScheduledBooking &&
      graceDeadlineMs &&
      Number.isFinite(graceDeadlineMs) &&
      nowMs > graceDeadlineMs &&
      consultation?.booking?.status !== 'COMPLETED' &&
      (!attState?.patient_joined_at || !attState?.doctor_joined_at),
  );
  const isNoAttendanceBooking =
    consultation?.notes?.attendance_outcome === 'NO_ATTENDANCE' || isGraceExpired;
  const isCancelledBooking =
    consultation?.booking?.status === 'CANCELLED' || isNoAttendanceBooking;

  const { messages: chatMessages, sendMessage } = useConsultationRealtime(
    !isTimeLocked && !isCancelledBooking && !roomLockMessage
      ? consultation?.id || encounterId || undefined
      : undefined,
  );
  const [authenticatedRoomUrl, setAuthenticatedRoomUrl] = useState<string | null>(null);
  const [liveVideo, setLiveVideo] = useState(false);
  const [sessionTimeExpired, setSessionTimeExpired] = useState(false);

  const handleDoctorTimeExpired = useCallback(() => {
    setSessionTimeExpired(true);
    setLiveVideo(false);
  }, []);

  useEffect(() => {
    const bookingId = consultation?.booking_id || consultation?.booking?.id;
    if (!bookingId || isTimeLocked || isCancelledBooking) return;
    void authorizedApiFetch(`/api/v1/consultations/${encodeURIComponent(bookingId)}/start`, {
      method: 'POST',
      body: JSON.stringify({ mode: consultation?.mode || 'VIDEO' }),
    }).then((res) => {
      if (!res.ok) {
        if (res.status === 403 || res.status === 400) {
          setRoomLockMessage(
            res.errorMessage || 'This scheduled consultation room is not yet open.',
          );
        }
        return;
      }
      setRoomLockMessage(null);
      if (res.data?.session_credentials) {
        const creds = res.data.session_credentials;
        if (creds.authenticated_room_url) setAuthenticatedRoomUrl(creds.authenticated_room_url);
        setLiveVideo(Boolean(creds.live_video));
      }
    });
  }, [consultation?.booking_id, consultation?.booking?.id, consultation?.mode, isTimeLocked, isCancelledBooking]);

  // 30-second attendance heartbeat & leave ping
  useEffect(() => {
    const activeId = consultation?.id || encounterId;
    if (!activeId || loadingConsult || !consultation || isTimeLocked || isCancelledBooking || roomLockMessage) {
      return;
    }
    const interval = setInterval(() => {
      void authorizedApiFetch(`/api/v1/consultations/${encodeURIComponent(activeId)}/heartbeat`, {
        method: 'POST',
      });
    }, 30_000);
    return () => {
      clearInterval(interval);
    };
  }, [consultation?.id, encounterId, loadingConsult, consultation, isTimeLocked, isCancelledBooking, roomLockMessage]);

  const activeConsultationId = consultation?.id || encounterId;

  const { data: patientContext, isLoading: loadingContext } = useQuery({
    queryKey: ['consultation', activeConsultationId, 'patient-context'],
    enabled: Boolean(activeConsultationId),
    queryFn: async () => {
      const res = await authorizedApiFetch(
        `/api/v1/consultations/${encodeURIComponent(activeConsultationId)}/patient-context`,
      );
      if (!res.ok) return null;
      return res.data;
    },
  });

  const [isMicOn, setIsMicOn] = useState(true);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [inputText, setInputText] = useState('');
  const [activeEhrTab, setActiveEhrTab] = useState<'SOAP' | 'PRESCRIPTION' | 'REFERRAL'>('SOAP');

  const [labTests, setLabTests] = useState('');
  const [imagingReferral, setImagingReferral] = useState('');
  const [referralCenter, setReferralCenter] = useState('');
  const [isSavingAction, setIsSavingAction] = useState(false);
  const [actionBanner, setActionBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const patient = patientContext?.patient || consultation?.booking?.patient;
  const patientProfile = patient?.patient_profile || patient;
  const triageLog = consultation?.booking?.triage_log;
  const doctorName = doctorProfile?.name || session?.user?.name || 'Attending Clinician';
  const mdcnNumber =
    doctorProfile?.doctor_profile?.mdcn_license_number ||
    doctorProfile?.mdcn_license_number ||
    doctorProfile?.public_id ||
    session?.user?.public_id ||
    '';

  const severeAndAllAllergies = useMemo(() => {
    const drug = Array.isArray(patientProfile?.drug_allergies) ? patientProfile.drug_allergies : [];
    const food = Array.isArray(patientProfile?.food_allergies) ? patientProfile.food_allergies : [];
    const env = Array.isArray(patientProfile?.environmental_allergies)
      ? patientProfile.environmental_allergies
      : [];
    const legacy = Array.isArray(patientProfile?.allergies) ? patientProfile.allergies : [];

    const structured = [
      ...drug.map((a: any) => ({ category: 'Drug', ...a })),
      ...food.map((a: any) => ({ category: 'Food', ...a })),
      ...env.map((a: any) => ({ category: 'Environmental', ...a })),
    ];

    return {
      structured,
      legacy: structured.length === 0 ? legacy : [],
      hasSevere: structured.some(
        (a: any) => a.severity === 'SEVERE_ANAPHYLAXIS' || a.severity === 'MODERATE',
      ),
      noKnown: Boolean(patientProfile?.no_known_allergies) && structured.length === 0 && legacy.length === 0,
    };
  }, [patientProfile]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    const ok = await sendMessage(inputText.trim());
    if (ok) setInputText('');
  };

  const handleSaveSOAP = async (soap: SOAPData) => {
    setIsSavingAction(true);
    setActionBanner(null);
    const res = await authorizedApiFetch(
      `/api/v1/consultations/${encodeURIComponent(encounterId)}/notes`,
      {
        method: 'POST',
        body: JSON.stringify({
          notes: {
            chief_complaint: soap.chiefComplaint,
            history_of_present_illness: soap.historyOfPresentIllness,
            assessment: soap.assessment,
            plan: soap.plan,
          },
        }),
      },
    );
    setIsSavingAction(false);
    if (!res.ok) {
      setActionBanner({ type: 'error', message: res.errorMessage || 'Failed to save SOAP note.' });
      return;
    }
    setActionBanner({
      type: 'success',
      message: 'Structured SOAP Encounter Note saved and audit-logged under NDPR.',
    });
    void queryClient.invalidateQueries({ queryKey: ['consultation', encounterId] });
  };

  const handleGeneratePdf = async (items: PrescriptionItem[]) => {
    const validItems = items.filter((item) => item.drugName.trim() && item.dosage.trim());
    if (validItems.length === 0) {
      setActionBanner({
        type: 'error',
        message: 'Add at least one medication with drug name and dosage before issuing.',
      });
      return;
    }
    setIsSavingAction(true);
    setActionBanner(null);
    const res = await authorizedApiFetch(
      `/api/v1/consultations/${encodeURIComponent(encounterId)}/prescriptions`,
      {
        method: 'POST',
        body: JSON.stringify({
          items: validItems.map((item) => ({
            drug_name: item.drugName.trim(),
            dosage: item.dosage.trim(),
            frequency: item.frequency.trim() || 'As directed',
            duration: item.duration.trim() || 'As directed',
            instructions: item.instructions?.trim() || undefined,
          })),
        }),
      },
    );
    setIsSavingAction(false);
    if (!res.ok) {
      setActionBanner({
        type: 'error',
        message: res.errorMessage || 'Failed to issue signed e-prescription.',
      });
      return;
    }
    setActionBanner({
      type: 'success',
      message: `Digital E-Prescription signed (${validItems.length} item${validItems.length > 1 ? 's' : ''}) and unlocked for patient & partner pharmacy lookup.`,
    });
    void queryClient.invalidateQueries({ queryKey: ['consultation', encounterId] });
  };

  const handleSaveReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!labTests.trim() && !imagingReferral.trim() && !referralCenter.trim()) {
      setActionBanner({
        type: 'error',
        message: 'Enter diagnostic lab investigations, imaging, or a referral facility first.',
      });
      return;
    }
    setIsSavingAction(true);
    setActionBanner(null);
    const res = await authorizedApiFetch(
      `/api/v1/clinical-docs/${encodeURIComponent(encounterId)}/referrals`,
      {
        method: 'POST',
        body: JSON.stringify({
          lab_tests: labTests.trim() || undefined,
          imaging_referral: imagingReferral.trim() || undefined,
          referral_center: referralCenter.trim() || undefined,
        }),
      },
    );
    setIsSavingAction(false);
    if (!res.ok) {
      setActionBanner({ type: 'error', message: res.errorMessage || 'Failed to save referral order.' });
      return;
    }
    setActionBanner({
      type: 'success',
      message: 'Diagnostic Lab & Specialist Referral order attached to this encounter.',
    });
    void queryClient.invalidateQueries({ queryKey: ['consultation', encounterId] });
  };

  const handleConcludeCall = async () => {
    setIsSavingAction(true);
    setActionBanner(null);
    const activeId = consultation?.id || encounterId;
    if (activeId) {
      await authorizedApiFetch(`/api/v1/consultations/${encodeURIComponent(activeId)}/leave`, {
        method: 'POST',
      });
    }
    const res = await authorizedApiFetch(
      `/api/v1/consultations/${encodeURIComponent(encounterId)}/end`,
      { method: 'POST' },
    );
    setIsSavingAction(false);
    if (!res.ok) {
      setActionBanner({ type: 'error', message: res.errorMessage || 'Failed to finalize encounter.' });
      return;
    }
    router.push('/consultations');
  };

  if (loadingConsult || loadingContext) {
    return (
      <div className="space-y-6">
        <WarmSkeleton variant="cards" count={2} />
        <WarmSkeleton variant="lines" count={5} />
      </div>
    );
  }

  if (consultError || !consultation) {
    return (
      <EmptyStateCard
        title="Consultation encounter unavailable"
        description={
          (consultError as Error)?.message ||
          'We could not locate this encounter or you do not have clinical assignment access.'
        }
        actionLabel="Return to Doctor Queue"
        actionHref="/dashboard"
      />
    );
  }

  if (isTimeLocked || isCancelledBooking || roomLockMessage) {
    const msLeft = scheduledStartMs ? Math.max(0, scheduledStartMs - nowMs) : 0;
    const minsLeft = Math.ceil(msLeft / 60000);
    const hoursLeft = Math.floor(minsLeft / 60);
    const remMins = minsLeft % 60;
    return (
      <div className="w-full max-w-2xl mx-auto py-8">
        <div className="bg-white rounded-2xl p-8 border border-[#efeeeb] shadow-xs text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#ebf0f8] text-[#4865ff] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-serif text-3xl text-[#080331] font-normal">
              {isCancelledBooking
                ? 'Consultation Cancelled'
                : 'Encounter Room Locked Until Scheduled Time'}
            </h1>
            <p className="text-sm text-[#747679] max-w-md mx-auto">
              {isCancelledBooking
                ? 'This booking was cancelled and cannot be started.'
                : roomLockMessage ||
                  'Scheduled consultation rooms cannot be entered before the booked date and time.'}
            </p>
          </div>
          {!isCancelledBooking && scheduledStartIso && (
            <div className="p-4 rounded-xl bg-[#f8f3eb] border border-[#efeeeb] space-y-1.5 text-xs">
              <div className="inline-flex items-center gap-1.5 font-semibold text-[#080331]">
                <Calendar className="w-4 h-4 text-[#0a3922]" />
                <span>
                  Booked Window: {new Date(scheduledStartIso).toLocaleString()}
                  {consultation?.booking?.slot?.end_time
                    ? ` – ${new Date(consultation.booking.slot.end_time).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}`
                    : ''}
                </span>
              </div>
              {patient?.name && (
                <p className="text-[#747679]">
                  Patient: {patient.name} ({patient.public_id || 'PAT'})
                </p>
              )}
              {minsLeft > 0 && (
                <p className="font-mono font-semibold text-[#0a3922]">
                  Unlocks in {hoursLeft > 0 ? `${hoursLeft}h ${remMins}m` : `${remMins}m`}
                </p>
              )}
            </div>
          )}
          <div className="pt-2">
            <Link
              href="/dashboard"
              className="px-6 py-3 rounded-full bg-[#0a3922] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Clinician Workspace</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const bmi =
    patientProfile?.height_cm && patientProfile?.weight_kg
      ? (
          Number(patientProfile.weight_kg) /
          Math.pow(Number(patientProfile.height_cm) / 100, 2)
        ).toFixed(1)
      : null;

  const age = patientProfile?.date_of_birth
    ? Math.max(
        0,
        Math.floor(
          (Date.now() - new Date(patientProfile.date_of_birth).getTime()) /
            (365.25 * 24 * 60 * 60 * 1000),
        ),
      )
    : null;

  return (
    <div className="space-y-6 pb-8">
      {/* Top Action & Return Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#080331] hover:text-[#4865ff]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Doctor Queue</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <ConsultationClosingAlert
            consultation={consultation}
            isActive={!consultation?.end_time && !sessionTimeExpired}
            role="DOCTOR"
            onTimeExpired={handleDoctorTimeExpired}
          />
          <span className="font-mono bg-white px-3 py-1 rounded-full border border-[#efeeeb] text-[#080331]">
            Encounter #{encounterId.slice(0, 8).toUpperCase()}
          </span>
          <span className="bg-[#e1f4df] text-[#0f3e17] px-3 py-1 rounded-full font-semibold">
            {consultation.mode || 'VIDEO'}
          </span>
        </div>
      </div>

      {sessionTimeExpired && !consultation?.end_time && (
        <div className="p-4 rounded-xl bg-[#ffede8] border border-[#ff643b]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5 text-[#080331]">
            <strong className="block text-sm font-semibold text-[#c93b18]">
              Allotted Consultation Time Ended
            </strong>
            <span>
              The video call timer has reached 00:00. Save any remaining SOAP or prescription notes, then conclude the session.
            </span>
          </div>
          <button
            type="button"
            disabled={isSavingAction}
            onClick={handleConcludeCall}
            className="px-5 py-2.5 rounded-full bg-[#ff643b] text-white font-semibold uppercase tracking-wider shrink-0 hover:brightness-110 transition disabled:opacity-60"
          >
            Conclude Call Now
          </button>
        </div>
      )}

      {/* Patient Medical Bio-Data & Severe Allergy Alert Banner */}
      <div className="bg-white rounded-xl p-5 sm:p-6 border border-[#efeeeb] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#747679]">
              Patient Clinical Context
            </span>
            <h1 className="font-serif text-2xl text-[#080331]">
              {patient?.name || 'Patient'}{' '}
              <span className="font-mono text-sm text-[#4865ff]">
                ({patient?.public_id || 'PAT-XXXX'})
              </span>
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#747679]">
              {age !== null && <span>{age} yrs</span>}
              {patientProfile?.biological_sex && <span>• {patientProfile.biological_sex}</span>}
              {patientProfile?.blood_group && patientProfile.blood_group !== 'UNKNOWN' && (
                <span className="bg-[#f8f3eb] text-[#080331] px-2 py-0.5 rounded-full font-semibold">
                  Blood: {patientProfile.blood_group}
                </span>
              )}
              {patientProfile?.genotype && patientProfile.genotype !== 'UNKNOWN' && (
                <span className="bg-[#f8f3eb] text-[#080331] px-2 py-0.5 rounded-full font-semibold">
                  Genotype: {patientProfile.genotype}
                </span>
              )}
              {bmi && (
                <span className="bg-[#ebf0f8] text-[#080331] px-2 py-0.5 rounded-full font-semibold">
                  BMI: {bmi} ({patientProfile.weight_kg}kg / {patientProfile.height_cm}cm)
                </span>
              )}
            </div>
          </div>

          {patientProfile?.emergency_contact?.name && (
            <div className="bg-[#f8f3eb] px-3.5 py-2.5 rounded-lg border border-[#efeeeb] text-xs">
              <span className="text-[10px] uppercase tracking-wider font-semibold text-[#747679] block">
                Emergency Contact
              </span>
              <strong className="text-[#080331]">
                {patientProfile.emergency_contact.name} (
                {patientProfile.emergency_contact.relationship || 'Next of Kin'})
              </strong>
              <span className="block font-mono text-[#080331]">
                {patientProfile.emergency_contact.phone}
              </span>
            </div>
          )}
        </div>

        {/* Categorized Allergy Alert Strip */}
        <div
          className={`p-3.5 rounded-lg border text-xs flex items-start gap-3 ${
            severeAndAllAllergies.hasSevere
              ? 'bg-[#ffede8] border-[#ff643b]/40 text-[#080331]'
              : severeAndAllAllergies.noKnown
              ? 'bg-[#e1f4df]/70 border-[#b1dbb8] text-[#0f3e17]'
              : 'bg-[#f8f3eb] border-[#efeeeb] text-[#080331]'
          }`}
        >
          <AlertTriangle
            className={`w-4 h-4 shrink-0 mt-0.5 ${
              severeAndAllAllergies.hasSevere
                ? 'text-[#ff643b]'
                : severeAndAllAllergies.noKnown
                ? 'text-[#0f3e17]'
                : 'text-[#4865ff]'
            }`}
          />
          <div className="space-y-1">
            <strong className="uppercase tracking-wider text-[11px] block">
              {severeAndAllAllergies.noKnown
                ? 'No Known Drug / Food / Environmental Allergies (NKA)'
                : 'Allergy Alert — Verify Prior to Prescribing'}
            </strong>
            {severeAndAllAllergies.structured.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {severeAndAllAllergies.structured.map((item: any, idx: number) => (
                  <span
                    key={`${item.substance}-${idx}`}
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      item.severity === 'SEVERE_ANAPHYLAXIS'
                        ? 'bg-[#ff643b] text-white'
                        : 'bg-white text-[#080331] border border-black/10'
                    }`}
                  >
                    [{item.category}] {item.substance} ({item.severity})
                    {item.reaction ? ` — ${item.reaction}` : ''}
                  </span>
                ))}
              </div>
            ) : severeAndAllAllergies.legacy.length > 0 ? (
              <span>{severeAndAllAllergies.legacy.join(', ')}</span>
            ) : (
              !severeAndAllAllergies.noKnown && (
                <span className="text-[#747679]">No allergies documented on profile yet.</span>
              )
            )}
          </div>
        </div>

        {/* Chronic Conditions, Active Meds & Surgical History */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-[#f8f3eb]/60 border border-[#efeeeb]">
            <span className="font-semibold text-[#080331] flex items-center gap-1.5 mb-1">
              <HeartPulse className="w-3.5 h-3.5 text-[#0f3e17]" />
              Chronic Conditions
            </span>
            <p className="text-[#747679]">
              {Array.isArray(patientProfile?.existing_conditions) &&
              patientProfile.existing_conditions.length > 0
                ? patientProfile.existing_conditions.join(', ')
                : 'None documented'}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-[#f8f3eb]/60 border border-[#efeeeb]">
            <span className="font-semibold text-[#080331] block mb-1">
              Current Medications
            </span>
            <p className="text-[#747679]">
              {(() => {
                const rawMeds = patientProfile?.current_medications;
                if (rawMeds && !Array.isArray(rawMeds) && typeof rawMeds === 'object') {
                  if (rawMeds.disclosure === 'NONE') return 'Patient reported no active medications';
                  if (rawMeds.disclosure === 'PREFER_NOT_TO_SAY')
                    return 'Patient prefers not to reveal';
                  const list = Array.isArray(rawMeds.items) ? rawMeds.items : [];
                  return list.length > 0
                    ? list
                        .map((m: any) =>
                          `${m.name || m.drug_name}${m.dosage ? ` (${m.dosage})` : ''}${
                            m.frequency ? ` ${m.frequency}` : ''
                          }`,
                        )
                        .join(', ')
                    : 'None documented';
                }
                return Array.isArray(rawMeds) && rawMeds.length > 0
                  ? rawMeds
                      .map((m: any) =>
                        typeof m === 'string'
                          ? m
                          : `${m.name || m.drug_name}${m.dosage ? ` (${m.dosage})` : ''}${
                              m.frequency ? ` ${m.frequency}` : ''
                            }`,
                      )
                      .join(', ')
                  : 'None documented';
              })()}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-[#f8f3eb]/60 border border-[#efeeeb]">
            <span className="font-semibold text-[#080331] block mb-1">
              Past Surgeries &amp; Hospitalizations
            </span>
            <p className="text-[#747679]">
              {(() => {
                const rawSurg = patientProfile?.past_surgeries;
                if (rawSurg && !Array.isArray(rawSurg) && typeof rawSurg === 'object') {
                  if (rawSurg.disclosure === 'NONE')
                    return 'Patient reported no past surgeries or hospitalizations';
                  if (rawSurg.disclosure === 'PREFER_NOT_TO_SAY')
                    return 'Patient prefers not to reveal';
                  const list = Array.isArray(rawSurg.items) ? rawSurg.items : [];
                  return list.length > 0
                    ? list
                        .map((s: any) => `${s.procedure}${s.year ? ` (${s.year})` : ''}`)
                        .join(', ')
                    : 'None documented';
                }
                return Array.isArray(rawSurg) && rawSurg.length > 0
                  ? rawSurg
                      .map((s: any) =>
                        typeof s === 'string'
                          ? s
                          : `${s.procedure}${s.year ? ` (${s.year})` : ''}`,
                      )
                      .join(', ')
                  : 'None documented';
              })()}
            </p>
          </div>
        </div>
      </div>

      {actionBanner && (
        <div
          className={`p-4 rounded-lg border text-xs flex items-center justify-between gap-3 ${
            actionBanner.type === 'success'
              ? 'bg-[#e1f4df] border-[#b1dbb8] text-[#0f3e17]'
              : 'bg-[#ffede8] border-[#ff643b]/40 text-[#c93b18]'
          }`}
        >
          <span className="font-medium">{actionBanner.message}</span>
          <button
            type="button"
            onClick={() => setActionBanner(null)}
            className="text-xs font-semibold underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Split Screen Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Video & Chat */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#080331] rounded-xl overflow-hidden  relative aspect-4/3 border border-[#080331]/20 flex flex-col justify-between p-5 text-white">
            <div className="flex items-center justify-between gap-2 z-10">
              <div className="bg-black/45 px-3 py-1 rounded-full text-xs font-medium flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#31ce01] animate-pulse" />
                <span>{patient?.name || 'Patient'}</span>
              </div>

              {(authenticatedRoomUrl || consultation.video_room_url) && (
                <a
                  href={authenticatedRoomUrl || consultation.video_room_url}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-white/15 hover:bg-white/25 text-white px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 transition"
                >
                  <span>Join Daily Room</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {liveVideo && authenticatedRoomUrl && isVideoOn ? (
              <iframe
                src={authenticatedRoomUrl}
                title="Manga Clinician Daily Video"
                allow="camera; microphone; fullscreen; display-capture; autoplay"
                className="w-full flex-1 my-2 rounded-xl border-0 bg-black"
              />
            ) : (
              <div className="text-center space-y-2 my-auto">
                <Video className="w-10 h-10 mx-auto text-[#31ce01]" />
                <p className="text-sm font-medium text-white/90">
                  {authenticatedRoomUrl || consultation.video_room_url
                    ? 'Encrypted Daily.co Telemedicine Room Ready'
                    : 'Telemedicine Encounter Channel Active'}
                </p>
                <p className="text-[11px] text-white/65 max-w-xs mx-auto">
                  {triageLog?.symptom_summary
                    ? `Triage summary: ${triageLog.symptom_summary}`
                    : 'Use the structured SOAP, E-Prescription, and Referral panels alongside this call.'}
                </p>
              </div>
            )}

            <div className="flex items-center justify-center gap-3 z-10">
              <div className="bg-black/60 backdrop-blur-md px-4 py-2 rounded-full border border-white/15 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsMicOn(!isMicOn)}
                  aria-label="Toggle microphone"
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition ${
                    isMicOn ? 'bg-white/20 text-white' : 'bg-[#ff643b] text-white'
                  }`}
                >
                  {isMicOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => setIsVideoOn(!isVideoOn)}
                  aria-label="Toggle camera"
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition ${
                    isVideoOn ? 'bg-white/20 text-white' : 'bg-[#ff643b] text-white'
                  }`}
                >
                  {isVideoOn ? <VideoIcon className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  disabled={isSavingAction}
                  onClick={handleConcludeCall}
                  className="bg-[#ff643b] text-white px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 hover:brightness-110 transition disabled:opacity-60"
                >
                  <PhoneOff className="w-3.5 h-3.5" />
                  <span>Conclude Call</span>
                </button>
              </div>
            </div>
          </div>

          {/* Patient Attachments */}
          {(() => {
            const atts: string[] = Array.isArray(consultation?.uploaded_images)
              ? consultation.uploaded_images
              : Array.isArray(consultation?.attachments)
              ? consultation.attachments
              : [];
            if (atts.length === 0) return null;
            return (
              <div className="bg-white rounded-xl p-4 border border-[#efeeeb] space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#080331]">
                  <ImageIcon className="w-4 h-4 text-[#4865ff]" />
                  <span>Uploaded Clinical Attachments ({atts.length})</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {atts.map((att: string, idx: number) => (
                    <a
                      key={`${att}-${idx}`}
                      href={att.startsWith('http') ? att : `${getApiBaseUrl()}${att}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-[#4865ff] underline bg-[#ebf0f8] px-3 py-1.5 rounded-xl"
                    >
                      Attachment #{idx + 1}
                    </a>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Clinical Dialogue Notes */}
          <div className="bg-white rounded-xl border border-[#efeeeb] flex flex-col h-[260px] overflow-hidden">
            <div className="p-3 border-b border-neutral-100 bg-[#f8f3eb]/40 flex items-center justify-between text-xs">
              <span className="font-semibold text-[#080331]">Session Notes &amp; Quick Prompts</span>
              <span className="text-[10px] font-mono text-[#747679]">NDPR Logged</span>
            </div>

            <div className="flex-1 p-3 overflow-y-auto space-y-2 text-xs">
              {chatMessages.length === 0 ? (
                <p className="text-[#747679] text-center py-8">
                  No session messages sent yet during this encounter.
                </p>
              ) : (
                chatMessages.map((msg) => {
                  const isDoctor = ['DOCTOR', 'LOCUM', 'THERAPIST'].includes(msg.sender_role);
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isDoctor ? 'items-end' : 'items-start'}`}
                    >
                      <span className="text-[9px] text-[#747679] mb-0.5">
                        {isDoctor ? msg.sender_name || doctorName : msg.sender_name || patient?.name || 'Patient'} •{' '}
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <div
                        className={`p-2.5 rounded-lg max-w-[85%] leading-relaxed ${
                          isDoctor
                            ? 'bg-[#0a3922] text-white rounded-tr-none'
                            : 'bg-[#f8f3eb] text-[#222326] border border-neutral-200 rounded-tl-none'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={handleSendMessage} className="p-2 border-t border-neutral-100 flex gap-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Send message to patient..."
                className="flex-1 text-xs border border-neutral-200 rounded-xl px-3 py-1.5 bg-[#f8f3eb]/30 focus:outline-none focus:border-[#4865ff]"
              />
              <button
                type="submit"
                className="bg-[#0a3922] text-white p-2 rounded-xl hover:bg-[#0f3e17] transition"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: EHR Workspace */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2 bg-white p-2 rounded-lg border border-[#efeeeb]">
            {(['SOAP', 'PRESCRIPTION', 'REFERRAL'] as const).map((tab, i) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveEhrTab(tab)}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition ${
                  activeEhrTab === tab
                    ? 'bg-[#0a3922] text-white shadow-xs'
                    : 'text-[#747679] hover:bg-neutral-50'
                }`}
              >
                {i + 1}.{' '}
                {tab === 'SOAP' ? 'SOAP Note' : tab === 'PRESCRIPTION' ? 'E-Prescription' : 'Lab & Referral'}
              </button>
            ))}
          </div>

          {activeEhrTab === 'SOAP' && (
            <StructuredSOAPForm
              patientId={patient?.public_id || ''}
              patientName={patient?.name || ''}
              initialData={{
                chiefComplaint:
                  consultation.notes?.chief_complaint || triageLog?.symptom_summary || '',
                historyOfPresentIllness: consultation.notes?.history_of_present_illness || '',
                assessment: consultation.notes?.assessment || '',
                plan: consultation.notes?.plan || '',
              }}
              onSave={handleSaveSOAP}
            />
          )}

          {activeEhrTab === 'PRESCRIPTION' && (
            <div className="space-y-4">
              {severeAndAllAllergies.hasSevere && (
                <div className="bg-[#ffede8] border border-[#ff643b]/40 p-3.5 rounded-lg text-xs text-[#080331] flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#ff643b] shrink-0" />
                  <span>
                    Check documented allergies before signing any new prescription order.
                  </span>
                </div>
              )}
              <EPrescriptionBuilder
                patientId={patient?.public_id || ''}
                patientName={patient?.name || ''}
                doctorName={doctorName}
                mdcnNumber={mdcnNumber}
                onGeneratePdf={handleGeneratePdf}
              />
            </div>
          )}

          {activeEhrTab === 'REFERRAL' && (
            <form
              onSubmit={handleSaveReferral}
              className="bg-[#b6ced5] rounded-xl p-6 sm:p-8 space-y-5 border border-[#080331]/10"
            >
              <div className="border-b border-[#080331]/15 pb-4">
                <span className="eyebrow-label text-[#080331] bg-white/70 px-3 py-1 rounded-full">
                  Diagnostic Order &amp; Specialist Referral
                </span>
                <h3 className="font-serif text-2xl text-[#080331] font-normal mt-2">
                  Order Diagnostic Lab Investigations
                </h3>
                <p className="text-xs text-[#080331]/80 mt-1">
                  Orders are immediately accessible to accredited partner diagnostic centers via the patient&apos;s ID.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                    Requested Laboratory Investigations
                  </label>
                  <textarea
                    rows={2}
                    value={labTests}
                    onChange={(e) => setLabTests(e.target.value)}
                    placeholder="e.g. Full Blood Count (FBC), Malaria Parasite (MP)"
                    className="w-full text-xs border border-white/60 rounded-xl p-3 bg-white focus:outline-none focus:border-[#4865ff]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                    Diagnostic Imaging / Ultrasound (If indicated)
                  </label>
                  <input
                    type="text"
                    value={imagingReferral}
                    onChange={(e) => setImagingReferral(e.target.value)}
                    placeholder="e.g. Chest X-Ray PA View"
                    className="w-full text-xs border border-white/60 rounded-xl p-2.5 bg-white focus:outline-none focus:border-[#4865ff]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331] mb-1">
                    Recommended Referral Facility or Specialist Center
                  </label>
                  <input
                    type="text"
                    value={referralCenter}
                    onChange={(e) => setReferralCenter(e.target.value)}
                    placeholder="e.g. General Hospital Cardiology Clinic"
                    className="w-full text-xs border border-white/60 rounded-xl p-2.5 bg-white focus:outline-none focus:border-[#4865ff]"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingAction}
                  className="bg-[#0a3922] text-white px-6 py-3 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#0f3e17] transition shadow-xs flex items-center gap-2 disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#31ce01]" />
                  <span>{isSavingAction ? 'Transmitting Order...' : 'Dispatch Referral Order'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
