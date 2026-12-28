'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  EmptyStateCard,
  TalkToDoctorLobbyCard,
  WarmSkeleton,
} from '@manga/design-system';
import { evaluateTriage, RedFlagCode } from '@manga/api-contract';
import { authorizedApiFetch, getAuthSession } from '@manga/portal-core/lib/api-client';
import {
  CLINICIAN_SPECIALTY_GROUPS,
  CLINICIAN_SPECIALTY_OPTIONS,
  ClinicianSpecialtyOption,
  getSpecialtyMeta,
  matchesClinicianSpecialty,
} from '@manga/portal-core/lib/clinician-specialties';
import {
  useCancelBooking,
  useDoctorSlots,
  usePatientProfile,
  usePlatformPricing,
  useQueueStatus,
  useRescheduleBooking,
  useUserBookings,
  useVerifiedDoctors,
} from '@manga/portal-core/hooks/use-portal-queries';
import {
  EmergencyTriageHaltModal,
  PatientEmergencyScreening,
} from '@manga/portal-core/components/patient/PatientEmergencyScreening';
import { PatientConsentForm } from '@manga/portal-core/components/patient/PatientConsentForm';
import { DoctorScheduleSlotPicker } from '@manga/portal-core/components/patient/DoctorScheduleSlotPicker';
import { PaystackCheckoutModal } from '@manga/portal-core/components/patient/PaystackCheckoutModal';
import { AppointmentDetailModal } from '@manga/portal-core/components/patient/AppointmentDetailModal';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  HelpCircle,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Stethoscope,
  X,
} from 'lucide-react';

type AppointmentTab = 'UPCOMING' | 'PAST' | 'CANCELLED' | 'ALL';

export default function PatientConsultationsPage() {
  const router = useRouter();
  const qc = useQueryClient();

  const [viewMode, setViewMode] = useState<'HUB' | 'BOOKING'>('HUB');
  const [activeTab, setActiveTab] = useState<AppointmentTab>('ALL');
  const [hubSearch, setHubSearch] = useState('');
  const [hubNotice, setHubNotice] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Hub Modals
  const [detailBooking, setDetailBooking] = useState<any | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<any | null>(null);
  const [rescheduleSlotId, setRescheduleSlotId] = useState<string | undefined>(undefined);
  const [cancelTarget, setCancelTarget] = useState<any | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  // Wizard Step State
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
  const [specialty, setSpecialty] =
    useState<ClinicianSpecialtyOption['value']>('General Practitioner');
  const [specialtySearch, setSpecialtySearch] = useState('');
  const [specialtySectionTab, setSpecialtySectionTab] = useState<'mental-behavioral' | 'medical'>('medical');
  const [consultationMode, setConsultationMode] = useState<'INSTANT' | 'SCHEDULED'>('INSTANT');
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | undefined>(undefined);
  const [selectedSlotId, setSelectedSlotId] = useState<string | undefined>(undefined);
  const [isFollowUp, setIsFollowUp] = useState(false);
  const [includeFollowUpAddon, setIncludeFollowUpAddon] = useState(false);

  // Checkout / Gateway Modal State
  const [paymentProvider, setPaymentProvider] = useState<'PAYSTACK' | 'FLUTTERWAVE'>('PAYSTACK');
  const [paymentMethod, setPaymentMethod] = useState<'CARD' | 'TRANSFER' | 'USSD'>('CARD');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [localConsented, setLocalConsented] = useState(false);
  const [createdBookingForCheckout, setCreatedBookingForCheckout] = useState<{
    id: string;
    bookingType: string;
  } | null>(null);
  const [paystackModalInit, setPaystackModalInit] = useState<any | null>(null);
  const [paystackModalOpen, setPaystackModalOpen] = useState(false);

  // Live Queries & Mutations
  const {
    data: bookings = [],
    isLoading: bookingsLoading,
    refetch: refetchBookings,
  } = useUserBookings(true);
  const cancelBooking = useCancelBooking();
  const rescheduleBooking = useRescheduleBooking();

  const { data: patientProfileData } = usePatientProfile(true);
  const { data: pricingConfig } = usePlatformPricing(true);
  const { data: allVerifiedDoctors = [], isLoading: doctorsLoading } = useVerifiedDoctors(
    undefined,
    viewMode === 'BOOKING' && step >= 2,
  );
  const { data: queueStatus } = useQueueStatus(viewMode === 'BOOKING' && step >= 2);
  const { data: doctorSlots = [], isLoading: slotsLoading } = useDoctorSlots(
    viewMode === 'BOOKING' && consultationMode === 'SCHEDULED' ? selectedDoctorId : undefined,
  );
  const { data: rescheduleSlots = [], isLoading: rescheduleSlotsLoading } = useDoctorSlots(
    rescheduleTarget?.doctor_id || rescheduleTarget?.doctor?.id,
  );

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);

  const selectedSpecialtyMeta = useMemo(() => getSpecialtyMeta(specialty), [specialty]);

  const matchingDoctors = useMemo(() => {
    return allVerifiedDoctors.filter((doc: any) =>
      matchesClinicianSpecialty(doc?.specialty, specialty),
    );
  }, [allVerifiedDoctors, specialty]);

  useEffect(() => {
    if (
      viewMode === 'BOOKING' &&
      consultationMode === 'SCHEDULED' &&
      matchingDoctors.length > 0 &&
      !selectedDoctorId
    ) {
      const firstId =
        matchingDoctors[0]?.user_id || matchingDoctors[0]?.user?.id || matchingDoctors[0]?.id;
      if (firstId) {
        setSelectedDoctorId(firstId);
        setSelectedSlotId(undefined);
      }
    } else if (
      viewMode === 'BOOKING' &&
      consultationMode === 'SCHEDULED' &&
      matchingDoctors.length > 0 &&
      selectedDoctorId &&
      !matchingDoctors.some((d: any) => (d.user_id || d.user?.id || d.id) === selectedDoctorId)
    ) {
      const firstId =
        matchingDoctors[0]?.user_id || matchingDoctors[0]?.user?.id || matchingDoctors[0]?.id;
      if (firstId) {
        setSelectedDoctorId(firstId);
        setSelectedSlotId(undefined);
      }
    }
  }, [viewMode, consultationMode, matchingDoctors, selectedDoctorId]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const session = getAuthSession();
    if (session?.user?.public_id) {
      setPatientId(session.user.public_id);
    }
    if (session?.user?.ndpr_consent && session?.user?.telemedicine_consent) {
      setLocalConsented(true);
    }
    const storedToken = window.sessionStorage.getItem('manga_triage_clearance_token');
    if (storedToken) {
      setTriageClearanceToken(storedToken);
    }

    if (params.get('followup') === '1') {
      setIsFollowUp(true);
      setConsultationMode('SCHEDULED');
    }
    if (params.get('followup_addon') === '1') {
      setIncludeFollowUpAddon(true);
    }
    const intentParam = params.get('intent');
    if (intentParam === 'schedule') {
      setConsultationMode('SCHEDULED');
    } else if (intentParam === 'instant') {
      setConsultationMode('INSTANT');
    }
    const specParam = params.get('specialty');
    if (specParam) {
      const matchedMeta = getSpecialtyMeta(specParam);
      if (matchedMeta) {
        setSpecialty(matchedMeta.value);
        setSpecialtySectionTab(matchedMeta.section);
        if (!matchedMeta.supportsInstantQueue) {
          setConsultationMode('SCHEDULED');
        }
      }
    }
    const docParam = params.get('doctorId');
    if (docParam) {
      setSelectedDoctorId(docParam);
      setConsultationMode('SCHEDULED');
    }

    if (params.get('new') === '1') {
      setViewMode('BOOKING');
      setStep(1);
    } else if (params.get('triage') === 'cleared') {
      setViewMode('BOOKING');
      setStep(2);
    }

    const psRef = params.get('reference') || params.get('trxref');
    if (psRef) {
      setViewMode('BOOKING');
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
          void qc.invalidateQueries({ queryKey: ['bookings'] });
          setTimeout(() => {
            if (verifyRes.data?.booking_status === 'IN_QUEUE' && pendingId) {
              router.push(`/consultation/${encodeURIComponent(pendingId)}`);
            } else {
              setViewMode('HUB');
              setActiveTab('UPCOMING');
              setHubNotice({
                type: 'success',
                message: 'Payment verified and appointment confirmed.',
              });
            }
          }, 900);
        } else {
          setBookingError(
            verifyRes.errorMessage ||
              'Payment verification failed. Please retry or contact support.',
          );
        }
      })();
    }
  }, [qc, router]);

  useEffect(() => {
    if (typeof window === 'undefined' || !Array.isArray(bookings) || bookings.length === 0) return;
    const targetId = new URLSearchParams(window.location.search).get('booking');
    if (targetId) {
      const matched = bookings.find((b: any) => b.id === targetId);
      if (matched) setDetailBooking(matched);
    }
  }, [bookings]);

  const hasConsented =
    localConsented ||
    Boolean(patientProfileData?.ndpr_consent && patientProfileData?.telemedicine_consent);

  const generalFee = pricingConfig?.general_consultation_fee ?? 10000;
  const generalFollowupFee = pricingConfig?.general_followup_fee ?? 5000;
  const mentalFee = pricingConfig?.mental_health_consultation_fee ?? 15000;
  const mentalFollowupFee = pricingConfig?.mental_health_followup_fee ?? 7500;
  const activeDiscountPercent = Number(patientProfileData?.active_discount_percent || 0);

  const hasCompleted14DayVisit = useMemo(() => {
    const cutoff = Date.now() - 14 * 24 * 60 * 60 * 1000;
    return Array.isArray(bookings)
      ? bookings.some(
          (b: any) =>
            (b.effective_status || b.status) === 'COMPLETED' &&
            new Date(b.created_at).getTime() >= cutoff,
        )
      : false;
  }, [bookings]);

  const getBaseFee = () => {
    const standardFee = selectedSpecialtyMeta.isMentalHealth ? mentalFee : generalFee;
    const followupFee = selectedSpecialtyMeta.isMentalHealth
      ? mentalFollowupFee
      : generalFollowupFee;
    if (isFollowUp && hasCompleted14DayVisit) {
      return followupFee;
    }
    return standardFee + (includeFollowUpAddon ? followupFee : 0);
  };

  const getFee = () => {
    const base = getBaseFee();
    return activeDiscountPercent > 0
      ? Math.round(base * (1 - activeDiscountPercent / 100))
      : base;
  };

  const formatNgn = (val: number) => val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  const startNewBookingFlow = () => {
    setHubNotice(null);
    setBookingError(null);
    setPaymentSuccess(false);
    setCreatedBookingForCheckout(null);
    setPaystackModalInit(null);
    setSelectedSlotId(undefined);
    setStep(1);
    setViewMode('BOOKING');
  };

  const runEvaluation = async (selectedCodes: string[]) => {
    setBookingError(null);
    setIsEvaluatingTriage(true);
    try {
      const session = getAuthSession();
      const activePatientId = session?.user?.id || session?.user?.public_id || patientId || 'PATIENT';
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
          result.clarifying_question ||
            'Please provide more details on symptom location and severity.',
        );
      } else {
        if (result.triage_clearance_token) {
          setTriageClearanceToken(result.triage_clearance_token);
          window.sessionStorage.setItem(
            'manga_triage_clearance_token',
            result.triage_clearance_token,
          );
        }
        setClarificationQuestion(null);
        setStep(2);
      }
    } finally {
      setIsEvaluatingTriage(false);
    }
  };

  const handleSelectSpecialty = (nextValue: ClinicianSpecialtyOption['value']) => {
    const meta = getSpecialtyMeta(nextValue);
    setSpecialty(nextValue);
    setSpecialtySectionTab(meta.section);
    setSelectedDoctorId(undefined);
    setSelectedSlotId(undefined);
    setCreatedBookingForCheckout(null);
    if (!meta.supportsInstantQueue) {
      setConsultationMode('SCHEDULED');
    }
  };

  const openPaystackForExistingBooking = async (booking: any) => {
    setHubNotice(null);
    setIsProcessingPayment(true);
    const payInit = await authorizedApiFetch('/api/v1/payments/initialize', {
      method: 'POST',
      body: JSON.stringify({
        booking_id: booking.id,
        provider: 'PAYSTACK',
        channel: 'CARD',
        is_followup: Boolean(booking.is_followup),
      }),
    });
    setIsProcessingPayment(false);

    if (!payInit.ok || !payInit.data?.reference) {
      setHubNotice({
        type: 'error',
        message: payInit.errorMessage || 'Could not initialize Paystack checkout.',
      });
      return;
    }

    setCreatedBookingForCheckout({
      id: booking.id,
      bookingType: booking.booking_type || 'SCHEDULED',
    });
    setPaystackModalInit(payInit.data);
    setPaystackModalOpen(true);
  };

  const handlePay = async () => {
    setBookingError(null);
    if (!triageClearanceToken) {
      setBookingError('Triage clearance token expired or missing. Please re-verify safety triage.');
      setStep(1);
      return;
    }

    const bookingType = selectedSpecialtyMeta.isMentalHealth
      ? 'THERAPY_MANDATORY_SLOT'
      : selectedSpecialtyMeta.supportsInstantQueue && consultationMode === 'INSTANT'
      ? 'INSTANT_QUEUE'
      : 'SCHEDULED';

    if (bookingType !== 'INSTANT_QUEUE' && !selectedSlotId) {
      setBookingError('Please select an available calendar slot before proceeding to checkout.');
      return;
    }

    setIsProcessingPayment(true);

    let bookingId = createdBookingForCheckout?.id;
    let activeBookingType = bookingType;

    if (!bookingId) {
      const bookingRes = await authorizedApiFetch('/api/v1/bookings', {
        method: 'POST',
        body: JSON.stringify({
          triage_clearance_token: triageClearanceToken,
          booking_type: bookingType,
          specialty,
          doctor_id: bookingType !== 'INSTANT_QUEUE' ? selectedDoctorId : undefined,
          slot_id: bookingType !== 'INSTANT_QUEUE' ? selectedSlotId : undefined,
          consultation_mode: 'VIDEO',
          is_followup: isFollowUp && hasCompleted14DayVisit,
          include_followup_addon: !isFollowUp && includeFollowUpAddon,
        }),
      });

      if (!bookingRes.ok || !bookingRes.data?.booking?.id) {
        setIsProcessingPayment(false);
        setBookingError(bookingRes.errorMessage || 'Failed to create booking record.');
        return;
      }

      bookingId = bookingRes.data.booking.id;
      activeBookingType = bookingRes.data.booking.booking_type || bookingType;
      setCreatedBookingForCheckout({ id: bookingId!, bookingType: activeBookingType });
    }

    const payInit = await authorizedApiFetch('/api/v1/payments/initialize', {
      method: 'POST',
      body: JSON.stringify({
        booking_id: bookingId,
        provider: paymentProvider,
        channel: paymentMethod === 'TRANSFER' ? 'BANK_TRANSFER' : paymentMethod,
        is_followup: isFollowUp && hasCompleted14DayVisit,
        include_followup_addon: !isFollowUp && includeFollowUpAddon,
      }),
    });

    setIsProcessingPayment(false);
    if (!payInit.ok || !payInit.data?.reference) {
      setBookingError(payInit.errorMessage || 'Payment initialization failed.');
      return;
    }

    setPaystackModalInit(payInit.data);
    setPaystackModalOpen(true);
  };

  const canNavigateToStep2 = Boolean(triageClearanceToken) || step >= 2;
  const canNavigateToStep3 =
    Boolean(triageClearanceToken) &&
    ((selectedSpecialtyMeta.supportsInstantQueue && consultationMode === 'INSTANT') ||
      Boolean(selectedDoctorId && selectedSlotId));

  const onlineDoctorsCount = allVerifiedDoctors.filter(
    (d: any) => d?.is_online || d?.doctor_profile?.is_online,
  ).length;

  // Hub Categorization (No Attendance belongs in Past)
  const upcomingList = useMemo(
    () =>
      bookings.filter((b: any) =>
        ['PENDING', 'IN_QUEUE', 'CONFIRMED'].includes(b.effective_status || b.status),
      ),
    [bookings],
  );
  const pastList = useMemo(
    () =>
      bookings.filter((b: any) => {
        const eff = b.effective_status || b.status;
        return eff === 'COMPLETED' || eff === 'NO_ATTENDANCE';
      }),
    [bookings],
  );
  const cancelledList = useMemo(
    () =>
      bookings.filter((b: any) => {
        const eff = b.effective_status || b.status;
        return eff === 'CANCELLED' || eff === 'REDIRECTED';
      }),
    [bookings],
  );

  const visibleBookings = useMemo(() => {
    const base =
      activeTab === 'UPCOMING'
        ? upcomingList
        : activeTab === 'PAST'
        ? pastList
        : activeTab === 'CANCELLED'
        ? cancelledList
        : bookings;
    const q = hubSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter((b: any) => {
      const hay = [
        b.id,
        b.booking_type,
        b.status,
        b.doctor?.name,
        b.doctor?.public_id,
        b.doctor?.doctor_profile?.specialty,
        b.consultation?.notes?.chief_complaint,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [activeTab, bookings, cancelledList, hubSearch, pastList, upcomingList]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setHubNotice(null);
    try {
      await cancelBooking.mutateAsync({
        bookingId: cancelTarget.id,
        reason: cancelReason.trim() || undefined,
      });
      setCancelTarget(null);
      setCancelReason('');
      setDetailBooking(null);
      setHubNotice({
        type: 'success',
        message: 'Appointment cancelled and any reserved calendar slot has been released.',
      });
    } catch (err: any) {
      setHubNotice({
        type: 'error',
        message: err?.message || 'Unable to cancel this appointment.',
      });
    }
  };

  const handleConfirmReschedule = async () => {
    if (!rescheduleTarget || !rescheduleSlotId) return;
    setHubNotice(null);
    try {
      await rescheduleBooking.mutateAsync({
        bookingId: rescheduleTarget.id,
        slotId: rescheduleSlotId,
        doctorId: rescheduleTarget.doctor_id || rescheduleTarget.doctor?.id,
      });
      setRescheduleTarget(null);
      setRescheduleSlotId(undefined);
      setDetailBooking(null);
      setHubNotice({
        type: 'success',
        message: 'Appointment rescheduled successfully.',
      });
    } catch (err: any) {
      setHubNotice({
        type: 'error',
        message: err?.message || 'Unable to reschedule this appointment.',
      });
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-10">
      {/* Shared Paystack Modal */}
      <PaystackCheckoutModal
        isOpen={paystackModalOpen}
        onClose={() => setPaystackModalOpen(false)}
        paymentInit={paystackModalInit}
        bookingId={createdBookingForCheckout?.id || ''}
        bookingType={createdBookingForCheckout?.bookingType || 'SCHEDULED'}
        paymentMethodLabel={paymentMethod}
        onVerifiedSuccess={({ bookingId, bookingType }) => {
          setPaystackModalOpen(false);
          setPaymentSuccess(true);
          void qc.invalidateQueries({ queryKey: ['bookings'] });
          void qc.invalidateQueries({ queryKey: ['patient', 'dashboard'] });
          void qc.invalidateQueries({ queryKey: ['patient', 'records'] });

          if (bookingType === 'INSTANT_QUEUE') {
            setTimeout(() => {
              router.push(`/consultation/${encodeURIComponent(bookingId)}`);
            }, 600);
          } else {
            setCreatedBookingForCheckout(null);
            setSelectedSlotId(undefined);
            setStep(1);
            setViewMode('HUB');
            setActiveTab('UPCOMING');
            setHubNotice({
              type: 'success',
              message:
                'Payment confirmed and appointment scheduled! Your consultation room will unlock automatically on the booked date & time.',
            });
          }
        }}
        onVerificationError={(msg) => setBookingError(msg)}
      />

      {viewMode === 'HUB' ? (
        <>
          {/* Hub Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-8">
            <div>
              <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal">
                Consultations &amp; Appointments
              </h1>
              <p className="text-xs sm:text-sm text-[#747679] mt-1">
                Manage upcoming appointments, review past clinician notes &amp; prescriptions, or start a new consultation booking.
              </p>
            </div>
            <button
              type="button"
              onClick={startNewBookingFlow}
              className="px-6 py-3 rounded-full bg-[#ff643b] text-white text-xs font-semibold uppercase tracking-wider hover:brightness-110 transition shadow-xs inline-flex items-center gap-2 self-start sm:self-auto min-w-max"
            >
              <Plus className="w-4 h-4" />
              <span>Book Consultation</span>
            </button>
          </div>

          {hubNotice && (
            <div
              className={`p-4 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                hubNotice.type === 'success'
                  ? 'bg-[#e1f4df] border-[#b1dbb8] text-[#0f3e17]'
                  : 'bg-[#ffede8] border-[#ff643b]/40 text-[#c93b18]'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{hubNotice.message}</span>
              </div>
              <button type="button" onClick={() => setHubNotice(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl p-5 border border-[#efeeeb] space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4865ff]">
                Upcoming Appointments
              </span>
              <div className="font-serif text-3xl text-[#080331]">{upcomingList.length}</div>
              <p className="text-[11px] text-[#747679]">Confirmed &amp; active queue visits</p>
            </div>
            <div className="bg-white rounded-xl p-5 border border-[#efeeeb] space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0f3e17]">
                Past / Concluded
              </span>
              <div className="font-serif text-3xl text-[#080331]">{pastList.length}</div>
              <p className="text-[11px] text-[#747679]">Completed encounters &amp; reports</p>
            </div>
            <div className="bg-white rounded-xl p-5 border border-[#efeeeb] space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#747679]">
                Cancelled
              </span>
              <div className="font-serif text-3xl text-[#080331]">{cancelledList.length}</div>
              <p className="text-[11px] text-[#747679]">Released slots &amp; closed requests</p>
            </div>
          </div>

          {/* Filter Tabs + Search */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-2xl border border-neutral-200">
              {(
                [
                  { id: 'ALL', label: `All (${bookings.length})` },
                  { id: 'UPCOMING', label: `Upcoming (${upcomingList.length})` },
                  { id: 'PAST', label: `Past (${pastList.length})` },
                  { id: 'CANCELLED', label: `Cancelled (${cancelledList.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                    activeTab === tab.id
                      ? 'bg-[#0a3922] text-white'
                      : 'text-[#747679] hover:text-[#080331]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative md:w-72">
              <Search className="w-3.5 h-3.5 text-[#747679] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={hubSearch}
                onChange={(e) => setHubSearch(e.target.value)}
                placeholder="Search doctor, specialty, or ID..."
                className="w-full text-xs border border-neutral-200 rounded-xl pl-9 pr-3 py-2.5 bg-white focus:outline-none focus:border-[#0a3922]"
              />
            </div>
          </div>

          {/* Appointments List */}
          {bookingsLoading ? (
            <WarmSkeleton variant="cards" count={3} />
          ) : visibleBookings.length === 0 ? (
            <EmptyStateCard
              icon={<Calendar className="w-6 h-6" />}
              title={
                activeTab === 'UPCOMING'
                  ? 'No upcoming appointments scheduled'
                  : activeTab === 'PAST'
                  ? 'No concluded consultations yet'
                  : activeTab === 'CANCELLED'
                  ? 'No cancelled appointments'
                  : 'No consultations yet'
              }
              description="Run our 60-second safety screening to enter the live GP queue or book a scheduled slot with a GP, Psychiatrist, Counsellor, or Clinical Psychologist."
              actionLabel="Book Consultation"
              onAction={startNewBookingFlow}
            />
          ) : (
            <div className="space-y-4">
              {visibleBookings.map((b: any) => {
                const effStatus = b.effective_status || b.status;
                const isNoAttendance = effStatus === 'NO_ATTENDANCE';
                const isInstant = b.booking_type === 'INSTANT_QUEUE';
                const isUpcoming = ['PENDING', 'IN_QUEUE', 'CONFIRMED'].includes(effStatus);
                const isCompleted = effStatus === 'COMPLETED';
                const isCancelled = effStatus === 'CANCELLED' || effStatus === 'REDIRECTED';
                const startIso = b.slot?.start_time || b.scheduled_at;
                const startMs = startIso ? new Date(startIso).getTime() : null;
                const isTimeLocked = Boolean(
                  !isInstant && isUpcoming && startMs && Number.isFinite(startMs) && nowMs < startMs,
                );
                const isUnpaid = isUpcoming && b.payment_status === 'UNPAID';
                const notes = b.consultation?.notes;
                const noAttRes = b.no_attendance_resolution || notes?.no_attendance_resolution || null;
                const rxCount = Array.isArray(b.consultation?.prescriptions)
                  ? b.consultation.prescriptions.length
                  : 0;

                return (
                  <div
                    key={b.id}
                    className="bg-white rounded-xl p-5 sm:p-6 border border-[#efeeeb] shadow-xs space-y-4"
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="space-y-1.5">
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
                            {isNoAttendance ? 'NO ATTENDANCE' : effStatus}
                          </span>
                          <span className="font-mono text-[11px] bg-[#f8f3eb] px-2 py-0.5 rounded text-[#080331]">
                            #{String(b.id).slice(0, 8).toUpperCase()}
                          </span>
                          <span className="text-[11px] font-semibold text-[#5a5c63]">
                            {isInstant
                              ? 'Instant Lobby Queue'
                              : b.booking_type === 'THERAPY_MANDATORY_SLOT'
                              ? 'Mental Health / Therapy'
                              : 'Scheduled Consultation'}
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                              b.payment_status === 'PAID'
                                ? 'bg-[#e1f4df] text-[#0f3e17]'
                                : 'bg-[#fff7ed] text-[#c2410c]'
                            }`}
                          >
                            {b.payment_status}
                          </span>
                        </div>

                        <h3 className="font-serif text-xl text-[#080331] font-normal">
                          {b.doctor?.name
                            ? `${b.doctor.name} (${b.doctor.public_id || 'DOC'})`
                            : 'Instant Queue — Next Verified Clinician'}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#747679]">
                          <span className="inline-flex items-center gap-1">
                            <Stethoscope className="w-3.5 h-3.5 text-[#0a3922]" />
                            {b.doctor?.doctor_profile?.specialty || 'General Practice'}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#4865ff]" />
                            {startIso
                              ? `Scheduled: ${new Date(startIso).toLocaleString()}`
                              : `Created: ${new Date(b.created_at).toLocaleString()}`}
                          </span>
                          {rxCount > 0 && (
                            <span className="inline-flex items-center gap-1 text-[#0f3e17] font-semibold">
                              <FileText className="w-3.5 h-3.5" />
                              {rxCount} E-Rx Issued
                            </span>
                          )}
                        </div>

                        {notes?.assessment && (
                          <p className="text-xs text-[#222326] bg-[#f8f3eb]/60 px-3 py-2 rounded-lg border border-[#efeeeb] mt-2">
                            <strong>Clinical Summary:</strong> {notes.assessment}
                          </p>
                        )}
                        {isNoAttendance && noAttRes && (
                          <p className="text-xs text-[#7c2d12] bg-[#fff7ed] px-3 py-2 rounded-lg border border-[#fdba74] mt-2">
                            <strong>No Attendance (+1h Grace Expired):</strong>{' '}
                            {Number(noAttRes.refund_amount_ngn || 0) > 0
                              ? `Refund ₦${Number(noAttRes.refund_amount_ngn).toLocaleString()}`
                              : 'Closed'}
                            {Number(noAttRes.patient_penalty_ngn || 0) > 0
                              ? ` • 5% Penalty ₦${Number(noAttRes.patient_penalty_ngn).toLocaleString()}`
                              : ''}
                            {Number(noAttRes.patient_discount_percent_awarded || 0) > 0
                              ? ' • +5% Next Consultation Discount Credited'
                              : ''}
                          </p>
                        )}
                      </div>

                      {/* Card Actions */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setDetailBooking(b)}
                          className="px-4 py-2 rounded-full border border-neutral-200 bg-white text-xs font-semibold text-[#080331] hover:bg-[#f8f3eb]"
                        >
                          {isCompleted ? 'View Report & Notes' : 'View Details'}
                        </button>

                        {isUnpaid && (
                          <button
                            type="button"
                            disabled={isProcessingPayment}
                            onClick={() => void openPaystackForExistingBooking(b)}
                            className="px-4 py-2 rounded-full bg-[#ff643b] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>Complete Payment</span>
                          </button>
                        )}

                        {isUpcoming && !isInstant && (
                          <button
                            type="button"
                            onClick={() => {
                              setRescheduleTarget(b);
                              setRescheduleSlotId(undefined);
                            }}
                            className="px-4 py-2 rounded-full border border-[#0a3922]/30 text-xs font-semibold text-[#0a3922] hover:bg-[#e1f4df]/40"
                          >
                            Reschedule
                          </button>
                        )}

                        {isUpcoming && (
                          <button
                            type="button"
                            onClick={() => {
                              setCancelTarget(b);
                              setCancelReason('');
                            }}
                            className="px-4 py-2 rounded-full bg-[#ffede8] text-xs font-semibold text-[#c93b18]"
                          >
                            Cancel
                          </button>
                        )}

                        {isUpcoming && !isUnpaid && (
                          isTimeLocked && startIso ? (
                            <span className="px-4 py-2 rounded-full bg-neutral-200 text-[#5a5c63] text-xs font-semibold inline-flex items-center gap-1.5">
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
                              onClick={() =>
                                router.push(
                                  `/consultation/${encodeURIComponent(b.consultation?.id || b.id)}`,
                                )
                              }
                              className="px-4 py-2 rounded-full bg-[#0a3922] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                            >
                              <span>Join Room</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* BOOKING WIZARD VIEW */
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  if (step === 1) {
                    setViewMode('HUB');
                  } else if (step === 2) {
                    setStep(1);
                  } else {
                    setStep(2);
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0a3922] hover:underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>
                  {step === 1
                    ? 'Back to Consultations'
                    : step === 2
                    ? 'Back to Safety Triage'
                    : 'Back to Consultation Mode & Slot'}
                </span>
              </button>

              <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal">
                {step === 1
                  ? 'Emergency Red-Flag Triage'
                  : step === 2
                  ? 'Choose Specialty & Consultation Mode'
                  : 'Consultation Checkout'}
              </h1>
            </div>

            {/* Interactive Linked Step Navigation */}
            <nav
              aria-label="Consultation booking steps"
              className="flex items-center gap-2 text-xs font-semibold text-[#747679] bg-white px-4 py-2 rounded-full border border-neutral-200 shadow-xs self-start sm:self-auto"
            >
              <button
                type="button"
                onClick={() => setStep(1)}
                className={`transition ${
                  step === 1
                    ? 'text-[#ff643b] font-bold'
                    : triageClearanceToken || step > 1
                    ? 'text-[#31ce01] hover:underline'
                    : 'text-[#747679]'
                }`}
              >
                1. Triage
              </button>
              <span>→</span>
              <button
                type="button"
                disabled={!canNavigateToStep2}
                onClick={() => canNavigateToStep2 && setStep(2)}
                className={`transition disabled:opacity-45 disabled:cursor-not-allowed ${
                  step === 2
                    ? 'text-[#ff643b] font-bold'
                    : step > 2
                    ? 'text-[#31ce01] hover:underline'
                    : 'hover:text-[#080331]'
                }`}
              >
                2. Slot
              </button>
              <span>→</span>
              <button
                type="button"
                disabled={!canNavigateToStep3}
                onClick={() => canNavigateToStep3 && setStep(3)}
                className={`transition disabled:opacity-45 disabled:cursor-not-allowed ${
                  step === 3 ? 'text-[#ff643b] font-bold' : 'hover:text-[#080331]'
                }`}
              >
                3. Pay
              </button>
            </nav>
          </div>

          {bookingError && (
            <div className="p-4 rounded-lg bg-[#ffede8] border border-[#ff643b]/40 text-xs text-[#080331]">
              {bookingError}
            </div>
          )}

          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-6">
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

              <div className="bg-white rounded-xl p-5 sm:p-6 border border-[#efeeeb] space-y-2.5">
                <label
                  htmlFor="booking-chief-complaint"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#080331]"
                >
                  Chief Complaint / Reason for Visit
                </label>
                <textarea
                  id="booking-chief-complaint"
                  rows={2}
                  value={chiefComplaint}
                  onChange={(e) => setChiefComplaint(e.target.value)}
                  placeholder="Briefly describe your symptoms so your clinician can prepare (e.g. headache, fever, skin rash). Phrases like 'severe pain' trigger a clarifying safety prompt."
                  className="w-full text-sm border border-neutral-200 rounded-xl p-3 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff]"
                />
              </div>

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

              {isFollowUp && (
                <div className="bg-[#ebf0f8] p-4 rounded-lg border border-[#4865ff]/30 flex flex-wrap items-center justify-between gap-3 text-xs text-[#080331]">
                  <div>
                    <strong className="block text-[#4865ff]">
                      Follow-Up Consultation Rate Pre-Selected
                    </strong>
                    <span className="text-[#5a5c63]">
                      Scheduled follow-up pricing (₦
                      {formatNgn(
                        selectedSpecialtyMeta.isMentalHealth
                          ? mentalFollowupFee
                          : generalFollowupFee,
                      )}
                      ) will apply at checkout.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsFollowUp(false)}
                    className="text-xs font-semibold text-[#4865ff] underline"
                  >
                    Switch to Standard Visit
                  </button>
                </div>
              )}

              {/* Pre-Loaded Bio-Data & Allergy Vault Summary */}
              {patientProfileData?.patient_profile && (
                <div className="bg-[#f8f3eb] p-4 rounded-xl border border-[#e6e3dc] flex flex-wrap items-center justify-between gap-3 text-xs text-[#080331]">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-semibold text-[#0a3922]">Pre-Loaded Health Vault:</span>
                    <span>
                      Blood Group:{' '}
                      <strong>{patientProfileData.patient_profile.blood_group || 'Not set'}</strong>
                    </span>
                    <span>
                      Genotype:{' '}
                      <strong>{patientProfileData.patient_profile.genotype || 'Not set'}</strong>
                    </span>
                    <span>
                      Allergies:{' '}
                      <strong>
                        {Array.isArray(patientProfileData.patient_profile.allergies) &&
                        patientProfileData.patient_profile.allergies.length > 0
                          ? patientProfileData.patient_profile.allergies.join(', ')
                          : patientProfileData.patient_profile.no_known_allergies
                          ? 'None known'
                          : 'Unrecorded'}
                      </strong>
                    </span>
                  </div>
                  <a href="/profile" className="text-xs font-semibold text-[#4865ff] underline">
                    Update Vault
                  </a>
                </div>
              )}

              {/* All 17 Platform Clinical Specialties (Grouped into 2 Marketing Sections) */}
              <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-2xl text-[#080331] font-normal">
                      Choose Clinical Specialty
                    </h2>
                    <p className="text-xs text-[#747679] mt-0.5">
                      Browse all 17 verified medical and mental health specialties available on Manga Healthcare.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-[#747679] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={specialtySearch}
                      onChange={(e) => setSpecialtySearch(e.target.value)}
                      placeholder="Filter specialties..."
                      className="w-full text-xs border border-neutral-200 rounded-xl pl-8 pr-3 py-2 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#0a3922]"
                    />
                  </div>
                </div>

                {/* 2-Group Section Switcher (Matches Marketing Dropdown) */}
                {!specialtySearch.trim() && (
                  <div className="flex flex-wrap gap-2 bg-[#f8f3eb] p-1.5 rounded-2xl border border-neutral-200/80">
                    {CLINICIAN_SPECIALTY_GROUPS.map((grp) => (
                      <button
                        key={grp.key}
                        type="button"
                        onClick={() => setSpecialtySectionTab(grp.key)}
                        className={`flex-1 min-w-[180px] py-2.5 px-4 rounded-xl text-xs font-semibold transition ${
                          specialtySectionTab === grp.key
                            ? 'bg-[#0a3922] text-white shadow-xs'
                            : 'text-[#5a5c63] hover:text-[#080331]'
                        }`}
                      >
                        {grp.title} ({grp.options.length})
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {CLINICIAN_SPECIALTY_OPTIONS.filter((opt) => {
                    const q = specialtySearch.trim().toLowerCase();
                    if (q) {
                      return (
                        opt.value.toLowerCase().includes(q) ||
                        opt.shortLabel.toLowerCase().includes(q) ||
                        opt.regulatoryBody.toLowerCase().includes(q) ||
                        (opt.aliases || []).some((a) => a.toLowerCase().includes(q))
                      );
                    }
                    return opt.section === specialtySectionTab;
                  }).map((opt) => {
                    const active = specialty === opt.value;
                    const price = opt.isMentalHealth ? mentalFee : generalFee;
                    return (
                      <button
                        key={opt.slug}
                        type="button"
                        onClick={() => handleSelectSpecialty(opt.value)}
                        className={`p-4 rounded-xl text-left border transition ${
                          active
                            ? 'border-[#0a3922] bg-[#e1f4df]/35 ring-2 ring-[#0a3922]/20'
                            : 'border-neutral-200 hover:bg-[#f8f3eb]/35'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span
                            className={`text-[10px] font-bold uppercase ${
                              opt.isMentalHealth ? 'text-[#4865ff]' : 'text-[#0f3e17]'
                            }`}
                          >
                            {opt.regulatoryBody}
                          </span>
                          <span className="font-mono text-xs font-bold text-[#080331]">
                            ₦{formatNgn(price)}
                          </span>
                        </div>
                        <h3 className="font-serif text-lg text-[#080331] leading-snug">
                          {opt.shortLabel}
                        </h3>
                        <p className="text-[11px] text-[#747679] mt-1 leading-snug">
                          {opt.supportsInstantQueue
                            ? 'Instant lobby queue or scheduled 30-min slot.'
                            : opt.isMentalHealth
                            ? 'Protected 45-min scheduled slot only.'
                            : `Scheduled ${opt.defaultSlotMinutes}-min specialist slot.`}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedSpecialtyMeta.supportsInstantQueue && (
                <div className="flex items-center gap-4 bg-white p-2 rounded-2xl border border-neutral-200">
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
                      consultationMode === 'SCHEDULED'
                        ? 'bg-[#0a3922] text-white'
                        : 'text-[#747679]'
                    }`}
                  >
                    Schedule Calendar Slot
                  </button>
                </div>
              )}

              {selectedSpecialtyMeta.supportsInstantQueue && consultationMode === 'INSTANT' ? (
                <TalkToDoctorLobbyCard
                  queuePosition={(queueStatus?.queue_length || 0) + 1}
                  estimatedWaitMinutes={queueStatus?.estimated_wait_minutes ?? 0}
                  doctorsOnline={
                    typeof queueStatus?.online_clinicians_count === 'number'
                      ? queueStatus.online_clinicians_count
                      : onlineDoctorsCount
                  }
                  feeAmountNgn={getFee()}
                  onJoinQueue={() => setStep(3)}
                  onScheduleSlot={() => setConsultationMode('SCHEDULED')}
                />
              ) : (
                <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#4865ff] uppercase">
                      <Calendar className="w-4 h-4" />
                      <span>
                        Select Verified {specialty} &amp; Available Slot
                      </span>
                    </div>
                    <span className="text-[11px] text-[#747679]">
                      {matchingDoctors.length} verified clinician
                      {matchingDoctors.length === 1 ? '' : 's'}
                    </span>
                  </div>

                  <DoctorScheduleSlotPicker
                    doctors={matchingDoctors}
                    doctorsLoading={doctorsLoading}
                    selectedDoctorId={selectedDoctorId}
                    onSelectDoctor={(id) => {
                      setSelectedDoctorId(id);
                      setSelectedSlotId(undefined);
                    }}
                    selectedSlotId={selectedSlotId}
                    onSelectSlot={(slotId) => setSelectedSlotId(slotId)}
                    slots={doctorSlots}
                    slotsLoading={slotsLoading}
                    allowDoctorSelection={true}
                    emptyTitle={`No verified ${specialty} clinicians available right now`}
                    emptyDescription="Check back shortly or switch to another clinical specialty."
                    emptyActionLabel={
                      !selectedSpecialtyMeta.isMentalHealth ? 'Use Instant Queue' : undefined
                    }
                    onEmptyAction={
                      !selectedSpecialtyMeta.isMentalHealth
                        ? () => setConsultationMode('INSTANT')
                        : undefined
                    }
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-neutral-100">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-5 py-2.5 rounded-full border border-neutral-200 text-xs font-semibold text-[#080331] inline-flex items-center gap-1.5"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back to Triage</span>
                    </button>

                    <button
                      type="button"
                      disabled={!selectedSlotId}
                      onClick={() => setStep(3)}
                      className="bg-[#ff643b] text-white px-6 py-3 rounded-full text-xs font-semibold uppercase tracking-wider hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
                    >
                      <span>Confirm Slot &amp; Proceed to Pay</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="bg-white rounded-xl p-6 sm:p-10 border border-[#efeeeb] space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-neutral-100 gap-4">
                <div>
                  {/* <span className="eyebrow-label text-[#4865ff] bg-[#ebf0f8] px-3 py-1 rounded-full">
                    Step 3: Secure Settlement • {specialty}
                  </span> */}
                  <h2 className="font-serif text-xl text-[#080331] font-normal mt-2">
                    Complete Your Consultation Booking
                  </h2>
                </div>
                <div className="text-right">
                  <span className="text-xs text-[#747679] block">Total Amount Due</span>
                  <div className="flex items-baseline justify-end gap-2">
                    {activeDiscountPercent > 0 && (
                      <span className="text-sm font-mono text-[#747679] line-through">
                        ₦{formatNgn(getBaseFee())}
                      </span>
                    )}
                    <span className="text-3xl font-serif text-[#080331]">
                      ₦{formatNgn(getFee())}
                    </span>
                  </div>
                  {activeDiscountPercent > 0 && (
                    <span className="text-[11px] font-semibold text-[#0f3e17] bg-[#e1f4df] px-2.5 py-0.5 rounded-full inline-block mt-1">
                      5% No-Attendance Credit Applied
                    </span>
                  )}
                </div>
              </div>

              {hasCompleted14DayVisit && isFollowUp ? (
                <div className="bg-[#ebf0f8] p-4 rounded-xl border border-[#4865ff]/30 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold text-[#080331] block">
                      Eligible 14-Day Returning Follow-Up Session
                    </span>
                    <p className="text-[11px] text-[#5a5c63]">
                      Separate continuity follow-up fee: ₦
                      {formatNgn(
                        selectedSpecialtyMeta.isMentalHealth
                          ? mentalFollowupFee
                          : generalFollowupFee,
                      )}{' '}
                      (standard fee waived based on your recent completed visit).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsFollowUp(false)}
                    className="text-xs font-semibold text-[#4865ff] underline"
                  >
                    Switch to Standard Visit
                  </button>
                </div>
              ) : (
                <div className="bg-[#f8f3eb] p-4 rounded-xl border border-neutral-200 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-[#080331] block">
                      Optional 14-Day Follow-Up Add-on (+₦
                      {formatNgn(
                        selectedSpecialtyMeta.isMentalHealth
                          ? mentalFollowupFee
                          : generalFollowupFee,
                      )}
                      )
                    </span>
                    <p className="text-[11px] text-[#5a5c63]">
                      Pre-add a follow-up continuity session within 14 days at the separate follow-up fee (₦
                      {formatNgn(
                        selectedSpecialtyMeta.isMentalHealth
                          ? mentalFollowupFee
                          : generalFollowupFee,
                      )}
                      ).
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={includeFollowUpAddon}
                    onClick={() => setIncludeFollowUpAddon((prev) => !prev)}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[#080331] cursor-pointer"
                  >
                    <span>{includeFollowUpAddon ? 'Added' : 'Add'}</span>
                    <span
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                        includeFollowUpAddon ? 'bg-[#0a3922]' : 'bg-[#d6d2c9]'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                          includeFollowUpAddon ? 'translate-x-[18px]' : 'translate-x-[3px]'
                        }`}
                      />
                    </span>
                  </button>
                </div>
              )}

              {/* Payment Gateway Selector (Paystack & Flutterwave) */}
              <div className="space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#747679] block">
                  Payment Gateway
                </span>
                <div className="grid grid-cols-2 gap-3">
                  {(['PAYSTACK', 'FLUTTERWAVE'] as const).map((gw) => (
                    <button
                      key={gw}
                      type="button"
                      onClick={() => setPaymentProvider(gw)}
                      className={`p-3 rounded-xl border text-xs font-semibold transition ${
                        paymentProvider === gw
                          ? 'border-[#0a3922] bg-[#e1f4df]/60 text-[#0a3922]'
                          : 'border-neutral-200 text-[#747679] hover:text-[#080331]'
                      }`}
                    >
                      {gw === 'PAYSTACK' ? 'Paystack (Nigeria)' : 'Flutterwave (Cards / Transfer / USSD)'}
                    </button>
                  ))}
                </div>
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
                  <span>Payment confirmed! Updating your consultations...</span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="px-5 py-3 rounded-full border border-neutral-200 text-xs font-semibold text-[#080331] inline-flex items-center gap-1.5"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back</span>
                    </button>
                    <span className="inline-flex items-center gap-1 text-xs text-[#747679]">
                      <Lock className="w-3.5 h-3.5 text-[#31ce01]" /> NDPR &amp; PCI-DSS Encrypted
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={isProcessingPayment || !hasConsented}
                    onClick={handlePay}
                    className="bg-[#ff643b] text-white px-7 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-2"
                  >
                    <span>
                      {!hasConsented
                        ? 'Accept Consent Above to Pay'
                        : isProcessingPayment
                        ? 'Please wait...'
                        : `Pay ₦${formatNgn(getFee())} Now`}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Full Appointment / Clinical Report Modal */}
      <AppointmentDetailModal
        booking={detailBooking}
        onClose={() => setDetailBooking(null)}
        onJoinRoom={(targetId) => {
          setDetailBooking(null);
          router.push(`/consultation/${encodeURIComponent(targetId)}`);
        }}
        onReschedule={(b) => {
          setDetailBooking(null);
          setRescheduleTarget(b);
          setRescheduleSlotId(undefined);
        }}
        onCancel={(b) => {
          setDetailBooking(null);
          setCancelTarget(b);
          setCancelReason('');
        }}
        onRated={() => void refetchBookings()}
      />

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reschedule-modal-title"
        >
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col border border-[#efeeeb] shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between bg-[#f8f3eb]/60">
              <div>
                <h2 id="reschedule-modal-title" className="font-serif text-2xl text-[#080331]">
                  Reschedule Appointment
                </h2>
                <p className="text-xs text-[#747679]">
                  Select a new available date and time with{' '}
                  {rescheduleTarget.doctor?.name || 'your clinician'}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="p-2 rounded-full text-[#747679] hover:bg-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto">
              <DoctorScheduleSlotPicker
                doctors={rescheduleTarget.doctor ? [rescheduleTarget.doctor] : []}
                selectedDoctorId={rescheduleTarget.doctor_id || rescheduleTarget.doctor?.id}
                selectedSlotId={rescheduleSlotId}
                onSelectSlot={(id) => setRescheduleSlotId(id)}
                slots={rescheduleSlots}
                slotsLoading={rescheduleSlotsLoading}
                allowDoctorSelection={false}
                lockedDoctorLabel={
                  rescheduleTarget.doctor?.name
                    ? `${rescheduleTarget.doctor.name} (${rescheduleTarget.doctor.public_id || 'DOC'})`
                    : 'Scheduled Clinician'
                }
              />
            </div>

            <div className="px-6 py-4 border-t border-neutral-100 bg-[#f8f3eb]/35 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="px-4 py-2 rounded-full border border-neutral-200 bg-white text-xs font-semibold text-[#747679]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!rescheduleSlotId || rescheduleBooking.isPending}
                onClick={() => void handleConfirmReschedule()}
                className="px-5 py-2.5 rounded-full bg-[#ff643b] hover:brightness-110 text-white text-xs font-semibold disabled:opacity-45"
              >
                {rescheduleBooking.isPending ? 'Saving...' : 'Confirm Reschedule'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancelTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-modal-title"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#efeeeb] shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-2">
              <h2 id="cancel-modal-title" className="font-serif text-2xl text-[#080331]">
                Cancel Appointment?
              </h2>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="p-1.5 rounded-full text-[#747679] hover:bg-[#f8f3eb]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#747679] leading-relaxed">
              This will cancel your appointment{' '}
              {cancelTarget.doctor?.name ? `with ${cancelTarget.doctor.name}` : ''} and release the
              reserved slot back to the clinician&apos;s calendar.
            </p>

            <div>
              <label className="block text-xs font-semibold text-[#080331] mb-1">
                Optional Reason
              </label>
              <textarea
                rows={2}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. Schedule conflict, symptoms resolved..."
                className="w-full text-xs border border-neutral-200 rounded-xl p-3 bg-[#f8f3eb]/20"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 rounded-full border border-neutral-200 text-xs font-semibold text-[#080331]"
              >
                Keep Appointment
              </button>
              <button
                type="button"
                disabled={cancelBooking.isPending}
                onClick={() => void handleConfirmCancel()}
                className="px-5 py-2 rounded-full bg-[#ff643b] text-white text-xs font-semibold disabled:opacity-50"
              >
                {cancelBooking.isPending ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
