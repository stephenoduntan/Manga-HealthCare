'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  PhoneCall,
  RefreshCw,
  Activity,
  X,
  Lock,
} from 'lucide-react';
import {
  DoctorPayoutBento,
  EmptyStateCard,
  WarmSkeleton,
} from '@manga/design-system';
import { authorizedApiFetch, getAuthSession, saveAuthSession } from '@manga/portal-core/lib/api-client';
import { OnboardingTourModal } from '@manga/portal-core/components/OnboardingTourModal';
import {
  useDoctorLedger,
  useDoctorProfile,
  useDoctorQueue,
  useUserBookings,
} from '@manga/portal-core/hooks/use-portal-queries';

export default function DoctorWorkspacePage() {
  const router = useRouter();
  const [doctorName, setDoctorName] = useState('Clinician');
  const [providerId, setProviderId] = useState('');
  const [mdcnNumber, setMdcnNumber] = useState('');
  const [verificationStatus, setVerificationStatus] = useState<'VERIFIED' | 'PENDING' | 'REJECTED'>('PENDING');
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [showIncompleteModal, setShowIncompleteModal] = useState(false);
  const [incompleteDismissed, setIncompleteDismissed] = useState(false);

  const { data: profileData, isLoading: profileLoading } = useDoctorProfile(true);
  const {
    data: queueData,
    isLoading: queueLoading,
    refetch: refetchQueue,
  } = useDoctorQueue(verificationStatus === 'VERIFIED');
  const { data: myBookings = [], isLoading: bookingsLoading } = useUserBookings(true);
  const { data: ledgerData } = useDoctorLedger(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const session = getAuthSession();
    if (session?.user) {
      if (session.user.name) setDoctorName(session.user.name);
      if (session.user.public_id) setProviderId(session.user.public_id);
      if (session.user.doctor_profile?.mdcn_license_number) {
        setMdcnNumber(session.user.doctor_profile.mdcn_license_number);
      }
      const sessStatus =
        session.user.doctor_profile?.verification_status || session.user.verification_status;
      if (sessStatus) setVerificationStatus(sessStatus);
      if (params.get('tour') === '1' || session.user.onboarding_tour_completed === false) {
        setIsTourOpen(true);
      }
    }
  }, []);

  useEffect(() => {
    if (!profileData) return;
    if (profileData.name) setDoctorName(profileData.name);
    if (profileData.public_id) setProviderId(profileData.public_id);
    if (profileData.doctor_profile?.mdcn_license_number) {
      setMdcnNumber(profileData.doctor_profile.mdcn_license_number);
    }
    if (profileData.verification_status) {
      setVerificationStatus(profileData.verification_status);
    }

    const session = getAuthSession();
    if (session?.access_token && session?.user) {
      const mergedUser = {
        ...session.user,
        verification_status:
          profileData.verification_status || session.user.verification_status,
        doctor_profile: profileData.doctor_profile || session.user.doctor_profile,
      };
      if (
        JSON.stringify(mergedUser.doctor_profile) !==
          JSON.stringify(session.user.doctor_profile) ||
        mergedUser.verification_status !== session.user.verification_status
      ) {
        saveAuthSession({ access_token: session.access_token, user: mergedUser });
      }
    }

    if (!profileData.doctor_profile?.profile_completed && !incompleteDismissed) {
      setShowIncompleteModal(true);
    } else if (profileData.doctor_profile?.profile_completed) {
      setShowIncompleteModal(false);
    }
  }, [profileData, incompleteDismissed]);

  const isRegistrationComplete = Boolean(profileData?.doctor_profile?.profile_completed);
  const queueItems: any[] = Array.isArray(queueData?.items) ? queueData.items : [];
  const queueLength =
    typeof queueData?.queue_length === 'number' ? queueData.queue_length : queueItems.length;
  const activeBookings = myBookings.filter((b: any) =>
    ['CONFIRMED', 'IN_QUEUE', 'PENDING'].includes(b.effective_status || b.status),
  );
  const completedEncounters = myBookings.filter(
    (b: any) => (b.effective_status || b.status) === 'COMPLETED',
  );

  const handleClaimEncounter = async (bookingId: string) => {
    const res = await authorizedApiFetch(`/api/v1/doctors/queue/${encodeURIComponent(bookingId)}/claim`, {
      method: 'POST',
    });
    const targetId = res.data?.consultation?.id || res.data?.booking?.id || bookingId;
    router.push(`/consultation/${encodeURIComponent(targetId)}`);
  };

  return (
    <div className="w-full space-y-8">
      <OnboardingTourModal
        role="DOCTOR"
        publicId={providerId || 'DOC-PENDING'}
        verificationStatus={verificationStatus}
        isOpen={isTourOpen}
        onClose={() => setIsTourOpen(false)}
      />

      {!isTourOpen && !profileLoading && profileData && !isRegistrationComplete && showIncompleteModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="incomplete-registration-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#141a29] border border-[#efeeeb] dark:border-[#2a3347] shadow-2xl p-6 sm:p-7 space-y-5 relative">
            <button
              type="button"
              onClick={() => {
                setIncompleteDismissed(true);
                setShowIncompleteModal(false);
              }}
              aria-label="Close registration prompt"
              className="absolute top-4 right-4 p-1.5 rounded-full text-[#747679] hover:bg-[#f8f3eb] dark:hover:bg-[#1f2937]"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-11 h-11 rounded-2xl bg-[#ffede8] text-[#ff643b] flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>

            <div className="space-y-2">
              <h2
                id="incomplete-registration-title"
                className="font-serif text-2xl text-[#080331] dark:text-white font-normal"
              >
                Complete Your Clinician Registration
              </h2>
              <p className="text-xs sm:text-sm text-[#747679] dark:text-slate-300 leading-relaxed">
                Your clinical credentials, availability schedule, payout account, and consent form are still incomplete. Submit them for admin vetting to unlock the live patient lobby and scheduled bookings.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => router.push('/onboarding/credentials')}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#ff643b] text-white text-xs font-semibold hover:brightness-110 transition"
              >
                Complete Registration
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIncompleteDismissed(true);
                  setShowIncompleteModal(false);
                }}
                className="px-5 py-2.5 rounded-full border border-neutral-200 dark:border-[#334155] text-xs font-semibold text-[#5a5c63] dark:text-slate-300 hover:bg-[#f8f3eb] dark:hover:bg-[#1e293b] transition"
              >
                Complete Later
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          {/* <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            MDCN Clinical Practice Portal
          </span> */}
          <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
            Clinician Workspace
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            {doctorName} ({providerId || '—'} {/*{mdcnNumber ? `• ${mdcnNumber}` : ''}*/})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold border ${
              verificationStatus === 'VERIFIED'
                ? 'bg-[#e1f4df] text-[#0f3e17] border-[#b1dbb8]'
                : verificationStatus === 'REJECTED'
                ? 'bg-red-50 text-red-700 border-red-200'
                : 'bg-[#ffede8] text-[#ff643b] border-[#ff643b]/40'
            }`}
          >
            {verificationStatus === 'VERIFIED'
              ? '● Live'
              : verificationStatus === 'REJECTED'
              ? 'Rejected'
              : 'Pending Admin Vetting'}
          </span>
          {!profileLoading && profileData && !isRegistrationComplete && (
            <button
              type="button"
              onClick={() => router.push('/onboarding/credentials')}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#ff643b] text-white text-xs font-semibold hover:brightness-110 transition"
            >
              Complete Registration
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Live Biweekly Ledger Bento */}
      <DoctorPayoutBento
        doctorName={doctorName}
        providerId={providerId || 'DOC-PENDING'}
        totalPatientsSeen={ledgerData?.completed_consultations ?? completedEncounters.length}
        accruedFeesNgn={ledgerData?.total_accrued_ngn ?? 0}
        daysUntilBiweeklyPayout={ledgerData?.settlement_schedule?.countdown?.days ?? 3}
        verificationStatus={verificationStatus}
      />

      {/* Instant Lobby Queue (Live — synced with Admin Live Ops) */}
      <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-100">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-serif text-2xl text-[#080331] font-normal">
                Instant Lobby Patient Queue
              </h2>
              {verificationStatus === 'VERIFIED' && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#e1f4df] text-[#0f3e17] border border-[#b1dbb8]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#31ce01]" />
                  {queueLength} Waiting • ~{queueData?.estimated_wait_minutes ?? queueLength * 4} min wait
                </span>
              )}
            </div>
            <p className="text-xs text-[#747679] mt-0.5">
              Live triage-cleared patients waiting in the Instant Consultation queue.
            </p>
          </div>
          {verificationStatus === 'VERIFIED' && (
            <button
              type="button"
              onClick={() => void refetchQueue()}
              className="px-4 py-2 rounded-full border border-neutral-200 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#f8f3eb] transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${queueLoading ? 'animate-spin' : ''}`} />
              {/* <span>Refresh Queue</span> */}
            </button>
          )}
        </div>

        {verificationStatus !== 'VERIFIED' ? (
          <EmptyStateCard
            title="Live Queue Locked Pending MDCN Verification"
            description="Complete your onboarding profile and submit for Admin vetting. Once verified, live waiting patients will appear here automatically."
            actionLabel="Complete Registration"
            actionHref="/onboarding/credentials"
          />
        ) : queueLoading || profileLoading ? (
          <WarmSkeleton variant="table" count={2} />
        ) : queueLength === 0 ? (
          <EmptyStateCard
            icon={<PhoneCall className="w-6 h-6" />}
            title="No patients waiting in the Instant Lobby"
            description="The live patient queue is currently empty. New instant-consultation bookings will stream here automatically."
          />
        ) : (
          <div className="space-y-3">
            {queueItems.map((item: any, idx: number) => {
              const waitedMins = item?.enqueued_at
                ? Math.max(0, Math.round((Date.now() - new Date(item.enqueued_at).getTime()) / 60000))
                : null;
              return (
                <div
                  key={item.booking_id}
                  className="p-5 rounded-xl bg-[#f8f3eb]/60 border border-[#efeeeb] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold text-[#0f3e17] bg-[#e1f4df] px-2 py-0.5 rounded-full">
                        #{item.current_position || idx + 1}
                      </span>
                      <strong className="text-sm text-[#080331]">
                        {item.patient_name || 'Patient'}
                      </strong>
                      <span className="font-mono text-xs bg-white px-2 py-0.5 rounded border border-neutral-200">
                        {item.patient_id}
                      </span>
                      {waitedMins !== null && (
                        <span className="text-[11px] text-[#747679]">
                          Waiting {waitedMins} min • Queued{' '}
                          {new Date(item.enqueued_at).toLocaleTimeString()}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#747679]">
                      {item.chief_complaint || 'Instant Consultation Queue'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleClaimEncounter(item.booking_id)}
                    className="bg-[#ff643b] text-white px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:brightness-110 shrink-0"
                  >
                    Claim &amp; Start Consultation
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Scheduled & Completed Encounters */}
      <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
          <h2 className="font-serif text-2xl text-[#080331] font-normal">
            Your Assigned Bookings &amp; Consultations
          </h2>
          <button
            type="button"
            onClick={() => router.push('/consultations')}
            className="text-xs font-semibold text-[#4865ff] hover:underline inline-flex items-center gap-1"
          >
            <span>View All Consultations</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {bookingsLoading ? (
          <WarmSkeleton variant="table" count={3} />
        ) : activeBookings.length === 0 && completedEncounters.length === 0 ? (
          <EmptyStateCard
            title="No assigned consultations yet"
            description="Claim a patient from the Instant Queue above or publish calendar availability slots for scheduled visits."
            actionLabel="Manage Schedule Slots"
            actionHref="/schedule"
          />
        ) : (
          <div className="space-y-3">
            {[...activeBookings, ...completedEncounters].map((b: any) => {
              const isScheduledFuture = Boolean(
                b.booking_type !== 'INSTANT_QUEUE' &&
                  b.status !== 'COMPLETED' &&
                  b.status !== 'CANCELLED' &&
                  b.slot?.start_time &&
                  Date.now() < new Date(b.slot.start_time).getTime(),
              );
              const schedTimeLabel = b.slot?.start_time
                ? new Date(b.slot.start_time).toLocaleString()
                : new Date(b.created_at).toLocaleString();
              return (
                <div
                  key={b.id}
                  className="p-4 rounded-lg bg-[#f8f3eb]/50 border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <strong className="text-sm text-[#080331] block">
                      {b.patient?.name || 'Patient'} ({b.patient?.public_id || '—'})
                    </strong>
                    <span className="text-xs text-[#747679]">
                      {b.booking_type} • Status: {b.status} • {schedTimeLabel}
                    </span>
                  </div>
                  {isScheduledFuture && b.slot?.start_time ? (
                    <span className="px-4 py-2 rounded-full bg-neutral-200 text-[#5a5c63] text-xs font-semibold inline-flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      <span>
                        Locked until{' '}
                        {new Date(b.slot.start_time).toLocaleString([], {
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
                      className="px-4 py-2 rounded-full bg-[#ebf0f8] text-[#4865ff] text-xs font-semibold"
                    >
                      Open Encounter EHR →
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
