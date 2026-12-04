'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PhoneCall, RefreshCw, Activity } from 'lucide-react';
import {
  DoctorPayoutBento,
  EmptyStateCard,
  WarmSkeleton,
} from '@manga/design-system';
import { authorizedApiFetch, getAuthSession } from '@/lib/api-client';
import { OnboardingTourModal } from '@/components/OnboardingTourModal';
import {
  useDoctorLedger,
  useDoctorProfile,
  useDoctorQueue,
  useUserBookings,
} from '@/hooks/use-portal-queries';

export default function DoctorWorkspacePage() {
  const router = useRouter();
  const [doctorName, setDoctorName] = useState('Clinician');
  const [providerId, setProviderId] = useState('');
  const [mdcnNumber, setMdcnNumber] = useState('');
  const [verificationStatus, setVerificationStatus] = useState<'VERIFIED' | 'PENDING' | 'REJECTED'>('PENDING');
  const [isTourOpen, setIsTourOpen] = useState(false);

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
  }, [profileData]);

  const queueItems: any[] = Array.isArray(queueData?.items) ? queueData.items : [];
  const activeBookings = myBookings.filter((b: any) =>
    ['CONFIRMED', 'IN_QUEUE', 'PENDING'].includes(b.status),
  );
  const completedEncounters = myBookings.filter((b: any) => b.status === 'COMPLETED');

  const handleClaimEncounter = async (bookingId: string) => {
    const res = await authorizedApiFetch(`/api/v1/doctors/queue/${encodeURIComponent(bookingId)}/claim`, {
      method: 'POST',
    });
    const targetId = res.data?.consultation?.id || res.data?.booking?.id || bookingId;
    router.push(`/doctor/consultation/${encodeURIComponent(targetId)}`);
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

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            MDCN Clinical Practice Portal
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
            Physician &amp; Locum Workspace
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            {doctorName} ({providerId || '—'} {mdcnNumber ? `• ${mdcnNumber}` : ''})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`px-4 py-2 rounded-full text-xs font-semibold border ${
              verificationStatus === 'VERIFIED'
                ? 'bg-[#e1f4df] text-[#0f3e17] border-[#b1dbb8]'
                : verificationStatus === 'REJECTED'
                ? 'bg-red-50 text-red-700 border-red-200'
                : 'bg-[#ffede8] text-[#ff643b] border-[#ff643b]/40'
            }`}
          >
            Verification:{' '}
            {verificationStatus === 'VERIFIED'
              ? 'Verified (Live)'
              : verificationStatus === 'REJECTED'
              ? 'Rejected'
              : 'Pending Admin Vetting'}
          </span>
          <button
            type="button"
            onClick={() => setIsTourOpen(true)}
            className="text-xs font-semibold text-[#4865ff] hover:underline"
          >
            Tour Guide
          </button>
        </div>
      </div>

      {/* Live Biweekly Ledger Bento */}
      <DoctorPayoutBento
        doctorName={doctorName}
        providerId={providerId || 'DOC-PENDING'}
        totalPatientsSeen={ledgerData?.completed_consultations ?? completedEncounters.length}
        accruedFeesNgn={ledgerData?.total_accrued_ngn ?? 0}
        daysUntilBiweeklyPayout={3}
        verificationStatus={verificationStatus}
      />

      {/* Instant Lobby Queue (Live) */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-100">
          <div>
            <h2 className="font-serif text-2xl text-[#080331] font-normal">
              Instant Lobby Patient Queue
            </h2>
            <p className="text-xs text-[#747679]">
              Triage-cleared patients waiting for immediate video/audio claim.
            </p>
          </div>
          {verificationStatus === 'VERIFIED' && (
            <button
              type="button"
              onClick={() => void refetchQueue()}
              className="px-4 py-2 rounded-full border border-neutral-200 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${queueLoading ? 'animate-spin' : ''}`} />
              <span>Refresh Queue</span>
            </button>
          )}
        </div>

        {verificationStatus !== 'VERIFIED' ? (
          <EmptyStateCard
            title="Live Queue Locked Pending MDCN Verification"
            description="Once Operations verifies your MDCN credentials, live patients from the Instant Queue will unlock automatically."
            actionLabel="Review Submitted Credentials"
            actionHref="/doctor/onboarding/credentials"
          />
        ) : queueLoading || profileLoading ? (
          <WarmSkeleton variant="table" count={2} />
        ) : queueItems.length === 0 ? (
          <EmptyStateCard
            icon={<PhoneCall className="w-6 h-6" />}
            title="No patients waiting in the Instant Lobby"
            description="Toggle On-Duty status or check your scheduled appointments below."
          />
        ) : (
          <div className="space-y-3">
            {queueItems.map((item: any) => (
              <div
                key={item.booking_id}
                className="p-5 rounded-2xl bg-[#f8f3eb]/60 border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <strong className="text-sm text-[#080331]">{item.patient_name}</strong>
                    <span className="font-mono text-xs bg-white px-2 py-0.5 rounded border border-neutral-200">
                      {item.patient_id}
                    </span>
                  </div>
                  <p className="text-xs text-[#747679]">
                    Chief Complaint: {item.chief_complaint || 'General Consultation'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleClaimEncounter(item.booking_id)}
                  className="bg-[#0a3922] text-white px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#0f3e17]"
                >
                  Claim &amp; Start Consultation
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Scheduled & Completed Encounters */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
          <h2 className="font-serif text-2xl text-[#080331] font-normal">
            Your Assigned Bookings &amp; Consultations
          </h2>
          <Activity className="w-5 h-5 text-[#4865ff]" />
        </div>

        {bookingsLoading ? (
          <WarmSkeleton variant="table" count={3} />
        ) : activeBookings.length === 0 && completedEncounters.length === 0 ? (
          <EmptyStateCard
            title="No assigned consultations yet"
            description="Claim a patient from the Instant Queue above or publish calendar availability slots for scheduled visits."
            actionLabel="Manage Schedule Slots"
            actionHref="/doctor/schedule"
          />
        ) : (
          <div className="space-y-3">
            {[...activeBookings, ...completedEncounters].map((b: any) => (
              <div
                key={b.id}
                className="p-4 rounded-2xl bg-[#f8f3eb]/50 border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <strong className="text-sm text-[#080331] block">
                    {b.patient?.name || 'Patient'} ({b.patient?.public_id || '—'})
                  </strong>
                  <span className="text-xs text-[#747679]">
                    {b.booking_type} • Status: {b.status} •{' '}
                    {new Date(b.created_at).toLocaleString()}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      `/doctor/consultation/${encodeURIComponent(b.consultation?.id || b.id)}`,
                    )
                  }
                  className="px-4 py-2 rounded-full bg-[#ebf0f8] text-[#4865ff] text-xs font-semibold"
                >
                  Open Encounter EHR →
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
