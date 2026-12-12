'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  EmptyStateCard,
  TalkToDoctorLobbyCard,
  WarmSkeleton,
} from '@manga/design-system';
import {
  evaluateTriage,
  RedFlagCode,
} from '@manga/api-contract';
import { authorizedApiFetch, getAuthSession } from '@manga/portal-core/lib/api-client';
import {
  useDoctorSlots,
  usePatientProfile,
  usePlatformPricing,
  useQueueStatus,
  useVerifiedDoctors,
} from '@manga/portal-core/hooks/use-portal-queries';
import {
  EmergencyTriageHaltModal,
  PatientEmergencyScreening,
} from '@manga/portal-core/components/patient/PatientEmergencyScreening';
import { PatientConsentForm } from '@manga/portal-core/components/patient/PatientConsentForm';
import {
  PhoneCall,
  Calendar,
  CheckCircle2,
  ArrowRight,
  HelpCircle,
  Lock,
  ShieldCheck,
} from 'lucide-react';

export default function PatientBookPage() {
  const router = useRouter();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [triageClearanceToken, setTriageClearanceToken] = useState<string | null>(null);
  const [patientId, setPatientId] = useState('');
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [clarificationQuestion, setClarificationQuestion] = useState<string | null>(null);
  const [clarificationAnswer, setClarificationAnswer] = useState('');
  const [flaggedSymptoms, setFlaggedSymptoms] = useState<string[]>([]);
  const [haltModalOpen, setHaltModalOpen] = useState(false);
  const [isEvaluatingTriage, setIsEvaluatingTriage] = useState(false);

  // Specialty & Mode
  const [specialty, setSpecialty] = useState<'GENERAL' | 'THERAPY'>('GENERAL');
  const [consultationMode, setConsultationMode] = useState<'INSTANT' | 'SCHEDULED'>('INSTANT');
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | undefined>(undefined);
  const [selectedSlotId, setSelectedSlotId] = useState<string | undefined>(undefined);
  const [isFollowUp, setIsFollowUp] = useState(false);

  // Payment State
  const [paymentMethod, setPaymentMethod] = useState<'CARD' | 'TRANSFER' | 'USSD'>('CARD');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [localConsented, setLocalConsented] = useState(false);

  const { data: patientProfileData } = usePatientProfile(true);
  const { data: pricingConfig } = usePlatformPricing(true);
  const { data: doctors = [], isLoading: doctorsLoading } = useVerifiedDoctors(
    specialty === 'THERAPY' ? 'Therapy' : undefined,
    step >= 2,
  );
  const { data: queueStatus } = useQueueStatus(step >= 2);
  const { data: doctorSlots = [], isLoading: slotsLoading } = useDoctorSlots(
    consultationMode === 'SCHEDULED' ? selectedDoctorId : undefined,
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const session = getAuthSession();
    if (session?.user?.public_id) {
      setPatientId(session.user.public_id);
    }
    if (session?.user?.ndpr_consent && session?.user?.telemedicine_consent) {
      setLocalConsented(true);
    }
    if (params.get('triage') === 'cleared') {
      setStep(2);
    }
    const storedToken = window.sessionStorage.getItem('manga_triage_clearance_token');
    if (storedToken) {
      setTriageClearanceToken(storedToken);
    }

    // Handle Paystack redirect callback verification (?reference=... or ?trxref=...)
    const psRef = params.get('reference') || params.get('trxref');
    if (psRef) {
      setStep(3);
      setIsProcessingPayment(true);
      void (async () => {
        const verifyRes = await authorizedApiFetch(
          `/api/v1/payments/verify/${encodeURIComponent(psRef)}`,
        );
        setIsProcessingPayment(false);
        if (verifyRes.ok && (verifyRes.data?.verified || verifyRes.data?.status === 'SUCCESS')) {
          setPaymentSuccess(true);
          const pendingId = window.sessionStorage.getItem('manga_pending_booking_id');
          window.sessionStorage.removeItem('manga_pending_booking_id');
          setTimeout(() => {
            router.push(
              pendingId
                ? `/patient/consultation/${encodeURIComponent(pendingId)}`
                : '/patient/records',
            );
          }, 900);
        } else {
          setBookingError(
            verifyRes.errorMessage || 'Payment verification failed. Please retry or contact support.',
          );
        }
      })();
    }
  }, [router]);

  const hasConsented =
    localConsented ||
    Boolean(patientProfileData?.ndpr_consent && patientProfileData?.telemedicine_consent);

  useEffect(() => {
    if (!selectedDoctorId && Array.isArray(doctors) && doctors.length > 0) {
      const firstId = doctors[0]?.user_id || doctors[0]?.user?.id || doctors[0]?.id;
      if (firstId) setSelectedDoctorId(firstId);
    }
  }, [doctors, selectedDoctorId]);

  const generalFee = pricingConfig?.general_consultation_fee ?? 10000;
  const generalFollowupFee = pricingConfig?.general_followup_fee ?? 5000;
  const mentalFee = pricingConfig?.mental_health_consultation_fee ?? 15000;
  const mentalFollowupFee = pricingConfig?.mental_health_followup_fee ?? 7500;

  const getFee = () => {
    if (isFollowUp) {
      return specialty === 'THERAPY' ? mentalFollowupFee : generalFollowupFee;
    }
    if (specialty === 'THERAPY') return mentalFee;
    return generalFee;
  };

  const formatNgn = (val: number) => val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  const runEvaluation = async (selectedCodes: string[]) => {
    setBookingError(null);
    setIsEvaluatingTriage(true);
    try {
      const activePatientId = getAuthSession()?.user?.public_id || patientId || 'PATIENT';
      const payload = {
        patient_id: activePatientId,
        selected_red_flags: selectedCodes as RedFlagCode[],
        chief_complaint: chiefComplaint.trim() || 'General clinical consultation request',
        clarification_response: clarificationAnswer || undefined,
      };

      const apiRes = await authorizedApiFetch('/api/v1/triage/evaluate', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const result = apiRes.ok && apiRes.data ? apiRes.data : evaluateTriage(payload);

      if (result.status === 'HALT_AND_REDIRECT') {
        setFlaggedSymptoms(result.symptoms_flagged || selectedCodes);
        setHaltModalOpen(true);
      } else if (result.status === 'ASK_CLARIFYING_QUESTION') {
        setClarificationQuestion(
          result.clarifying_question || 'Please provide more details on symptom location and severity.',
        );
      } else {
        if (result.triage_clearance_token) {
          setTriageClearanceToken(result.triage_clearance_token);
          window.sessionStorage.setItem('manga_triage_clearance_token', result.triage_clearance_token);
        }
        setClarificationQuestion(null);
        setStep(2);
      }
    } finally {
      setIsEvaluatingTriage(false);
    }
  };

  const handleSelectSpecialty = (type: 'GENERAL' | 'THERAPY') => {
    setSpecialty(type);
    setSelectedDoctorId(undefined);
    setSelectedSlotId(undefined);
    if (type === 'THERAPY') {
      setConsultationMode('SCHEDULED');
    }
  };

  const handlePay = async () => {
    setBookingError(null);
    if (!triageClearanceToken) {
      setBookingError('Triage clearance token expired or missing. Please re-verify safety triage.');
      setStep(1);
      return;
    }

    const bookingType =
      specialty === 'THERAPY'
        ? 'THERAPY_MANDATORY_SLOT'
        : consultationMode === 'INSTANT'
        ? 'INSTANT_QUEUE'
        : 'SCHEDULED';

    if (bookingType !== 'INSTANT_QUEUE' && !selectedSlotId) {
      setBookingError('Please select an available calendar slot before proceeding to checkout.');
      return;
    }

    setIsProcessingPayment(true);
    const bookingRes = await authorizedApiFetch('/api/v1/bookings', {
      method: 'POST',
      body: JSON.stringify({
        triage_clearance_token: triageClearanceToken,
        booking_type: bookingType,
        specialty: specialty === 'THERAPY' ? 'Mental Health & Therapy' : 'General Practice',
        doctor_id: bookingType !== 'INSTANT_QUEUE' ? selectedDoctorId : undefined,
        slot_id: bookingType !== 'INSTANT_QUEUE' ? selectedSlotId : undefined,
        consultation_mode: 'VIDEO',
        is_followup: isFollowUp,
      }),
    });

    if (!bookingRes.ok || !bookingRes.data?.booking?.id) {
      setIsProcessingPayment(false);
      setBookingError(bookingRes.errorMessage || 'Failed to create booking record.');
      return;
    }

    const bookingId = bookingRes.data.booking.id;
    const payInit = await authorizedApiFetch('/api/v1/payments/initialize', {
      method: 'POST',
      body: JSON.stringify({
        booking_id: bookingId,
        provider: 'PAYSTACK',
        channel: paymentMethod === 'TRANSFER' ? 'BANK_TRANSFER' : paymentMethod,
        is_followup: isFollowUp,
        callback_url:
          typeof window !== 'undefined' ? `${window.location.origin}/patient/book` : undefined,
      }),
    });

    if (!payInit.ok) {
      setIsProcessingPayment(false);
      setBookingError(payInit.errorMessage || 'Payment initialization failed.');
      return;
    }

    if (payInit.data?.authorization_url && !payInit.data.authorization_url.includes('sandbox')) {
      window.sessionStorage.setItem('manga_pending_booking_id', bookingId);
      window.location.href = payInit.data.authorization_url;
      return;
    }

    if (payInit.data?.reference) {
      await authorizedApiFetch(`/api/v1/payments/verify/${encodeURIComponent(payInit.data.reference)}`);
    }

    setIsProcessingPayment(false);
    setPaymentSuccess(true);
    setTimeout(() => {
      router.push(`/patient/consultation/${encodeURIComponent(bookingId)}`);
    }, 900);
  };

  const onlineDoctorsCount = doctors.filter(
    (d: any) => d?.is_online || d?.doctor_profile?.is_online,
  ).length;

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-8">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
            {step === 1
              ? 'Step 1: Emergency Red-Flag Triage'
              : step === 2
              ? 'Step 2: Choose Consultation Mode'
              : 'Step 3: Paystack Secure Checkout'}
          </h1>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-[#747679] bg-white px-4 py-2 rounded-full border border-neutral-200 shadow-xs">
          <span className={step === 1 ? 'text-[#ff643b]' : 'text-[#31ce01]'}>1. Triage</span>
          <span>→</span>
          <span className={step === 2 ? 'text-[#ff643b]' : step > 2 ? 'text-[#31ce01]' : ''}>
            2. Slot
          </span>
          <span>→</span>
          <span className={step === 3 ? 'text-[#ff643b]' : ''}>3. Pay</span>
        </div>
      </div>

      {bookingError && (
        <div className="p-4 rounded-lg bg-[#ffede8] border border-[#ff643b]/40 text-xs text-[#080331]">
          {bookingError}
        </div>
      )}

      {/* STEP 1 */}
      {step === 1 && (
        <div className="space-y-6">
          {/* <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#080331]">
              Primary Reason for Consultation / Chief Complaint <span className="text-[#ff3b3b]">*</span>
            </label>
            <textarea
              rows={2}
              value={chiefComplaint}
              onChange={(e) => setChiefComplaint(e.target.value)}
              placeholder="Describe your symptoms (e.g. fever for 2 days, skin rash on arm, headache)"
              className="w-full text-sm border border-neutral-200 rounded-xl p-3 focus:outline-none focus:border-[#4865ff] bg-[#f8f3eb]/20"
            />
          </div> */}

          {clarificationQuestion && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runEvaluation([]);
              }}
              className="bg-[#ebf0f8] rounded-xl p-6 sm:p-8 border border-[#4865ff]/30 space-y-4"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[#4865ff] uppercase tracking-wider">
                <HelpCircle className="w-4 h-4" />
                <span>Single Clarifying Question Prompt</span>
              </div>
              <p className="text-sm font-medium text-[#080331]">{clarificationQuestion}</p>
              <input
                type="text"
                value={clarificationAnswer}
                onChange={(e) => setClarificationAnswer(e.target.value)}
                placeholder="Provide location and severity details..."
                className="w-full text-sm border border-neutral-300 rounded-xl p-3 bg-white"
                required
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="bg-[#4865ff] text-white px-5 py-2.5 rounded-full text-xs font-semibold uppercase"
                >
                  Submit Clarification
                </button>
              </div>
            </form>
          )}

          <PatientEmergencyScreening
            isSubmitting={isEvaluatingTriage}
            onTriagePass={() => void runEvaluation([])}
            onTriageHalt={(flagged) => void runEvaluation(flagged)}
          />
        </div>
      )}

      <EmergencyTriageHaltModal
        isOpen={haltModalOpen}
        flaggedCodes={flaggedSymptoms}
        onClose={() => setHaltModalOpen(false)}
      />

      {/* STEP 2 */}
      {step === 2 && (
        <div className="space-y-8">
          <div className="bg-[#e1f4df] p-4 rounded-lg border border-[#b1dbb8] flex items-center justify-between text-xs text-[#0f3e17]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#31ce01]" />
              <span>
                <strong>Triage Cleared:</strong> 0 Red-Flag symptoms detected.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-xs font-semibold text-[#0a3922] underline"
            >
              Edit Triage
            </button>
          </div>

          <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-4">
            <h2 className="font-serif text-2xl text-[#080331] font-normal">Choose Clinical Specialty</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => handleSelectSpecialty('GENERAL')}
                className={`p-5 rounded-lg text-left border transition ${
                  specialty === 'GENERAL'
                    ? 'border-[#0a3922] bg-[#e1f4df]/30 ring-2 ring-[#0a3922]/20'
                    : 'border-neutral-200'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase text-[#0f3e17]">General Physician</span>
                  <span className="font-mono text-xs font-bold text-[#080331]">
                    ₦{formatNgn(generalFee)}
                  </span>
                </div>
                <h3 className="font-serif text-lg text-[#080331]">General Medical Consultation</h3>
                <p className="text-xs text-[#747679] mt-1">
                  Instant lobby queue or scheduled appointment with MDCN GP.
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleSelectSpecialty('THERAPY')}
                className={`p-5 rounded-lg text-left border transition ${
                  specialty === 'THERAPY'
                    ? 'border-[#0a3922] bg-[#ebf0f8]/50 ring-2 ring-[#0a3922]/20'
                    : 'border-neutral-200'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase text-[#4865ff]">Mental Health &amp; Therapy</span>
                  <span className="font-mono text-xs font-bold text-[#080331]">
                    ₦{formatNgn(mentalFee)}
                  </span>
                </div>
                <h3 className="font-serif text-lg text-[#080331]">Clinical Psychologist / Counselor</h3>
                <p className="text-xs text-[#747679] mt-1">
                  45-minute protected calendar slot booking required.
                </p>
              </button>
            </div>
          </div>

          {specialty === 'GENERAL' && (
            <div className="flex items-center gap-4 bg-white p-2 rounded-lg border border-neutral-200">
              <button
                type="button"
                onClick={() => setConsultationMode('INSTANT')}
                className={`flex-1 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider transition ${
                  consultationMode === 'INSTANT' ? 'bg-[#0a3922] text-white' : 'text-[#747679]'
                }`}
              >
                Talk to Doctor Now (Instant Queue)
              </button>
              <button
                type="button"
                onClick={() => setConsultationMode('SCHEDULED')}
                className={`flex-1 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider transition ${
                  consultationMode === 'SCHEDULED' ? 'bg-[#0a3922] text-white' : 'text-[#747679]'
                }`}
              >
                Schedule a Calendar Slot
              </button>
            </div>
          )}

          {specialty === 'GENERAL' && consultationMode === 'INSTANT' ? (
            <TalkToDoctorLobbyCard
              queuePosition={(queueStatus?.queue_length || 0) + 1}
              estimatedWaitMinutes={queueStatus?.estimated_wait_minutes ?? 0}
              doctorsOnline={
                typeof queueStatus?.online_clinicians_count === 'number'
                  ? queueStatus.online_clinicians_count
                  : onlineDoctorsCount
              }
              onJoinQueue={() => setStep(3)}
              onScheduleSlot={() => setConsultationMode('SCHEDULED')}
            />
          ) : (
            <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#4865ff] uppercase">
                <Calendar className="w-4 h-4" />
                <span>Select Verified Clinician &amp; Available Slot</span>
              </div>

              {doctorsLoading ? (
                <WarmSkeleton variant="cards" count={2} />
              ) : doctors.length === 0 ? (
                <EmptyStateCard
                  title="No verified clinicians available for calendar booking yet"
                  description="Check back shortly or switch to General Medical Instant Queue if clinicians are online."
                  actionLabel={specialty === 'GENERAL' ? 'Use Instant Queue' : undefined}
                  onAction={specialty === 'GENERAL' ? () => setConsultationMode('INSTANT') : undefined}
                />
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {doctors.map((doc: any) => {
                      const docUserId = doc.user_id || doc.user?.id || doc.id;
                      const active = selectedDoctorId === docUserId;
                      return (
                        <button
                          key={docUserId}
                          type="button"
                          onClick={() => {
                            setSelectedDoctorId(docUserId);
                            setSelectedSlotId(undefined);
                          }}
                          className={`p-4 rounded-lg border text-left transition ${
                            active
                              ? 'border-[#0a3922] bg-[#e1f4df]/40'
                              : 'border-neutral-200 hover:bg-[#f8f3eb]/40'
                          }`}
                        >
                          <strong className="text-sm text-[#080331] block">
                            {doc.user?.name || doc.name || 'Verified Clinician'}
                          </strong>
                          <span className="text-xs text-[#747679]">
                            {doc.specialty} • {doc.user?.public_id || ''}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {slotsLoading ? (
                    <WarmSkeleton variant="lines" count={2} />
                  ) : doctorSlots.length === 0 ? (
                    <EmptyStateCard
                      title="No open slots published by this clinician yet"
                      description="Choose another clinician above or enter the General Practice instant lobby queue."
                    />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {doctorSlots.map((slot: any) => (
                        <button
                          key={slot.id}
                          type="button"
                          disabled={slot.is_booked}
                          onClick={() => setSelectedSlotId(slot.id)}
                          className={`p-3.5 rounded-xl text-xs border text-left transition disabled:opacity-40 ${
                            selectedSlotId === slot.id
                              ? 'border-[#0a3922] bg-[#e1f4df] text-[#0a3922] font-semibold'
                              : 'border-neutral-200'
                          }`}
                        >
                          {new Date(slot.start_time).toLocaleString()}
                        </button>
                      ))}
                    </div>
                  )}

                  {selectedSlotId && (
                    <div className="flex justify-end pt-2">
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="bg-[#0a3922] text-white px-6 py-3 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#0f3e17]"
                      >
                        Confirm Slot &amp; Proceed to Pay
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* STEP 3 */}
      {step === 3 && (
        <div className="bg-white rounded-xl p-6 sm:p-10 border border-[#efeeeb] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-neutral-100 gap-4">
            <div>
              <span className="eyebrow-label text-[#4865ff] bg-[#ebf0f8] px-3 py-1 rounded-full">
                Step 3: Secure Settlement
              </span>
              <h2 className="font-serif text-3xl text-[#080331] font-normal mt-2">
                Paystack Checkout
              </h2>
            </div>
            <div className="text-right">
              <span className="text-xs text-[#747679] block">Total Amount Due</span>
              <span className="text-3xl font-serif text-[#080331]">₦{formatNgn(getFee())}</span>
            </div>
          </div>

          <div className="bg-[#f8f3eb] p-4 rounded-lg border border-neutral-200 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-[#080331] block">
                14-Day Follow-Up Consultation?
              </span>
              <p className="text-[11px] text-[#747679]">
                Discounted follow-up rate: ₦
                {formatNgn(specialty === 'THERAPY' ? mentalFollowupFee : generalFollowupFee)}.
              </p>
            </div>
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#0a3922]">
              <input
                type="checkbox"
                checked={isFollowUp}
                onChange={(e) => setIsFollowUp(e.target.checked)}
                className="w-4 h-4 accent-[#0a3922]"
              />
              <span>Apply Follow-up</span>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {(['CARD', 'TRANSFER', 'USSD'] as const).map((method) => (
              <button
                key={method}
                type="button"
                onClick={() => setPaymentMethod(method)}
                className={`p-4 rounded-lg border text-xs font-semibold ${
                  paymentMethod === method
                    ? 'border-[#0a3922] bg-[#e1f4df] text-[#0a3922]'
                    : 'border-neutral-200 text-[#747679]'
                }`}
              >
                {method}
              </button>
            ))}
          </div>

          {!hasConsented && (
            <div className="p-5 sm:p-6 rounded-lg bg-[#ffede8]/65 border-2 border-[#ff643b]/40 space-y-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#ff643b] shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#ff643b] block">
                    Mandatory Final Step Gate
                  </span>
                  <h3 className="font-serif text-xl text-[#080331] font-normal">
                    Accept NDPR &amp; Telemedicine Consent to Complete Booking
                  </h3>
                  <p className="text-xs text-[#222326] mt-1">
                    You deferred consent during onboarding. Please review and select &ldquo;I
                    Agree&rdquo; below to unlock checkout and finalize your consultation booking.
                  </p>
                </div>
              </div>

              <PatientConsentForm
                agreeLabel="I Agree"
                onConsented={() => {
                  setLocalConsented(true);
                  setBookingError(null);
                }}
              />
            </div>
          )}

          {paymentSuccess ? (
            <div className="p-4 rounded-lg bg-[#e1f4df] border border-[#b1dbb8] text-xs font-semibold text-[#0f3e17] flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#31ce01]" />
              <span>Payment confirmed! Entering your consultation room...</span>
            </div>
          ) : (
            <div className="flex items-center justify-between pt-2">
              <span className="inline-flex items-center gap-1 text-xs text-[#747679]">
                <Lock className="w-3.5 h-3.5 text-[#31ce01]" /> NDPR &amp; PCI-DSS Encrypted
              </span>
              <button
                type="button"
                disabled={isProcessingPayment || !hasConsented}
                onClick={handlePay}
                className="bg-[#0a3922] text-white px-7 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#0f3e17] disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-2"
              >
                <span>
                  {!hasConsented
                    ? 'Accept Consent Above to Pay'
                    : isProcessingPayment
                    ? 'Processing Payment...'
                    : `Pay ₦${formatNgn(getFee())} Now`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
