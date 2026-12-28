'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  PhoneCall,
  Calendar,
  FileText,
  Bell,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  Download,
  Sparkles,
  MapPin,
  Megaphone,
  Lock,
} from 'lucide-react';
import { EmptyStateCard, WarmSkeleton } from '@manga/design-system';
import { getAuthSession } from '@manga/portal-core/lib/api-client';
import { OnboardingTourModal } from '@manga/portal-core/components/OnboardingTourModal';
import { usePortalPreferences } from '@manga/portal-core/components/AppProviders';
import {
  usePatientDashboard,
  usePlatformAnnouncements,
  useQueueStatus,
  useServiceLocations,
  useVerifiedDoctors,
} from '@manga/portal-core/hooks/use-portal-queries';

export default function PatientHomePage() {
  const [patientId, setPatientId] = useState('');
  const [patientName, setPatientName] = useState('Patient');
  const [isTourOpen, setIsTourOpen] = useState(false);
  const { location } = usePortalPreferences();

  const { data: dashboard, isLoading: dashboardLoading } = usePatientDashboard(true);
  const { data: verifiedDoctors = [] } = useVerifiedDoctors(undefined, true);
  const { data: queueStatus } = useQueueStatus(true);
  const { data: locData } = useServiceLocations(true);
  const { data: announcements = [] } = usePlatformAnnouncements(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const session = getAuthSession();
    if (session?.user?.public_id) {
      setPatientId(session.user.public_id);
    }
    if (session?.user?.name) {
      setPatientName(session.user.name);
    }
    if (params.get('tour') === '1' || (session?.user && session.user.onboarding_tour_completed === false)) {
      setIsTourOpen(true);
    }
  }, []);

  const upcomingBookings = Array.isArray(dashboard?.upcoming_bookings)
    ? dashboard.upcoming_bookings
    : [];
  const activePrescriptions = Array.isArray(dashboard?.active_prescriptions)
    ? dashboard.active_prescriptions
    : [];
  const recentConsultations = Array.isArray(dashboard?.recent_consultations)
    ? dashboard.recent_consultations
    : [];
  const reminders = Array.isArray(dashboard?.followup_reminders)
    ? dashboard.followup_reminders
    : [];

  const nextUpcoming = upcomingBookings[0] || null;
  const latestRx = activePrescriptions[0] || null;
  const latestConsult = recentConsultations[0] || null;
  const onlineDoctorsCount = verifiedDoctors.filter(
    (d: any) => d?.is_online || d?.doctor_profile?.is_online,
  ).length;
  const liveOnlineDoctorsCount =
    typeof queueStatus?.online_clinicians_count === 'number'
      ? queueStatus.online_clinicians_count
      : onlineDoctorsCount;
  const matchedAdminLocation = Array.isArray(locData?.locations)
    ? locData.locations.find(
        (l) => l.state.toLowerCase() === (location.state || 'Lagos').toLowerCase(),
      )
    : undefined;
  const activeEmergencyLine =
    matchedAdminLocation?.effective_emergency_number ||
    locData?.general_emergency?.emergency_number ||
    '112';
  const activeAmbulanceLine =
    matchedAdminLocation?.effective_ambulance_number ||
    locData?.general_emergency?.ambulance_number ||
    '767';

  return (
    <div className="w-full space-y-8">
      <OnboardingTourModal
        role="PATIENT"
        publicId={patientId || 'PAT-NEW'}
        isOpen={isTourOpen}
        onClose={() => setIsTourOpen(false)}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold text-[#0f3e17]">
            Welcome, {patientName} {patientId ? `(${patientId})` : ''}
          </span>
          {/* <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#080331] bg-white px-3 py-1 rounded-full border border-[#efeeeb]">
            <MapPin className="w-3 h-3 text-[#ff643b]" />
            <span>
              {location.city}, {matchedAdminLocation?.state || location.state} • Emergency:{' '}
              <strong className="font-mono">{activeEmergencyLine}</strong> / Amb:{' '}
              <strong className="font-mono">{activeAmbulanceLine}</strong>
            </span>
          </span> */}
        </div>
        <button
          type="button"
          onClick={() => setIsTourOpen(true)}
          className="text-xs font-semibold text-[#4865ff] hover:underline"
        >
          View Onboarding Guide
        </button>
      </div>

      {/* Live Admin Announcements & Alerts */}
      {/* {Array.isArray(announcements) && announcements.length > 0 && (
        <div className="space-y-2">
          {announcements.slice(0, 2).map((item: any) => (
            <div
              key={item.id}
              className={`rounded-xl p-4 border flex items-start gap-3 text-xs ${
                item.type === 'ALERT'
                  ? 'bg-[#ffede8] border-[#ff643b]/40 text-[#080331]'
                  : 'bg-[#ebf0f8] border-[#4865ff]/30 text-[#080331]'
              }`}
            >
              <Megaphone
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  item.type === 'ALERT' ? 'text-[#ff643b]' : 'text-[#4865ff]'
                }`}
              />
              <div>
                <strong className="block">{item.title}</strong>
                <span className="text-[#222326]">{item.message}</span>
              </div>
            </div>
          ))}
        </div>
      )} */}

      {/* Upcoming Appointment Banner (Real API Data) */}
      {dashboardLoading ? (
        <WarmSkeleton variant="lines" count={2} />
      ) : nextUpcoming ? (
        <div className="bg-[#ebf0f8] rounded-xl p-5 sm:p-6 border border-[#4865ff]/25 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-lg bg-[#4865ff] text-white flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-white text-[#4865ff] px-2.5 py-0.5 rounded-full">
                  Upcoming Consultation ({nextUpcoming.status})
                </span>
                {/* <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0f3e17] bg-[#e1f4df] px-2.5 py-0.5 rounded-full">
                  <Bell className="w-3 h-3 text-[#31ce01]" />
                  {reminders.length > 0 ? `${reminders.length} Reminder Active` : 'Notifications Ready'}
                </span> */}
              </div>
              <h2 className="font-serif text-xl text-[#080331] font-normal">
                {nextUpcoming.doctor
                  ? `${nextUpcoming.doctor.name} (${nextUpcoming.doctor.public_id})`
                  : 'Instant Lobby Queue — Next Available Clinician'}
              </h2>
              <p className="text-xs text-[#747679]">
                {nextUpcoming.slot?.start_time
                  ? `${new Date(nextUpcoming.slot.start_time).toLocaleString()} • ${nextUpcoming.booking_type}`
                  : `Created ${new Date(nextUpcoming.created_at).toLocaleString()} • ${nextUpcoming.booking_type}`}
              </p>
            </div>
          </div>

          {(() => {
            const isInstantUpcoming = nextUpcoming.booking_type === 'INSTANT_QUEUE';
            const scheduledStartMs = nextUpcoming.slot?.start_time
              ? new Date(nextUpcoming.slot.start_time).getTime()
              : null;
            const isRoomLocked = Boolean(
              !isInstantUpcoming && scheduledStartMs && Date.now() < scheduledStartMs,
            );
            return (
              <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
                <Link
                  href={`/book?booking=${encodeURIComponent(nextUpcoming.id)}`}
                  className="bg-white text-[#080331] border border-neutral-200 px-4 py-2.5 rounded-full text-xs font-semibold hover:bg-[#f8f3eb] transition"
                >
                  Manage Appointment
                </Link>
                {isRoomLocked && nextUpcoming.slot?.start_time ? (
                  <span className="bg-neutral-200 text-[#5a5c63] px-4 py-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      Opens{' '}
                      {new Date(nextUpcoming.slot.start_time).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </span>
                ) : (
                  <Link
                    href={`/consultation/${encodeURIComponent(
                      nextUpcoming.consultation?.id || nextUpcoming.id,
                    )}`}
                    className="bg-[#080331] text-white px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition inline-flex items-center gap-2"
                  >
                    <span>Enter Waiting Room</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            );
          })()}
        </div>
      ) : (
        <div className="bg-[#ebf0f8] rounded-xl p-5 sm:p-6 border border-[#4865ff]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider bg-white text-[#4865ff] px-2.5 py-0.5 rounded-full">
              No Upcoming Appointments
            </span>
            <p className="text-sm font-medium text-[#080331]">
              Complete your Medical Bio-Data profile or start a safety triage check to consult a verified clinician.
            </p>
          </div>
          <Link
            href="/profile"
            className="bg-white text-[#080331] border border-neutral-200 px-4 py-2 rounded-full text-xs font-semibold hover:bg-[#f8f3eb] transition shrink-0"
          >
            Complete Health Profile →
          </Link>
        </div>
      )}

      {/* Action Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#0a3922] rounded-xl p-8 md:p-10 text-white relative overflow-hidden shadow-[0_16px_36px_rgba(75,68,57,0.12)] border border-[#0f3e17] flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 bg-white/10 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider text-[#d2f2e3]">
              <span className="w-2 h-2 rounded-full bg-[#31ce01]" />
              <span>
                Instant Lobby Active • {liveOnlineDoctorsCount} Online •{' '}
                {queueStatus?.queue_length ?? 0} Waiting • ~{queueStatus?.estimated_wait_minutes ?? 0} min wait
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-normal leading-tight">
              Talk to Doctor Now
            </h1>

            <p className="text-sm text-[#cfe7d3] leading-relaxed max-w-lg">
              Enter the live triage queue for non-emergency consultations. Mandatory 8-symptom safety screen runs first (~60s).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/book?new=1&intent=instant&specialty=general-practitioner"
              className="bg-[#ff643b] text-white px-7 py-4 rounded-full text-xs font-semibold uppercase tracking-wider hover:brightness-110 transition shadow-[0_8px_20px_rgba(255,100,59,0.3)] inline-flex items-center gap-2 active:scale-95"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Start Safety Triage &amp; Join Lobby</span>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            {/* <span className="eyebrow-label text-[#4865ff] bg-[#ebf0f8] px-3 py-1 rounded-full inline-block">
              Calendar Booking • Mandatory for Therapy
            </span> */}
            <h2 className="font-serif text-2xl sm:text-3xl text-[#080331] font-normal">
              Book Clinical / Therapy Session
            </h2>
            <p className="text-xs sm:text-sm text-[#747679] leading-relaxed">
              Browse MDCN-verified doctors and mental health therapists filtered by specialty, spoken language, and protected calendar slots.
            </p>
          </div>

          <div className="space-y-3">
            <Link
              href="/book?new=1&intent=schedule"
              className="w-full bg-[#f8f3eb] hover:bg-[#e1f4df]/60 text-[#080331] border border-[#080331]/20 px-6 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider transition flex items-center justify-center gap-2"
            >
              <Calendar className="w-4 h-4 text-[#0f3e17]" />
              <span>Book a Session</span>
            </Link>
            <p className="text-[11px] text-center text-[#747679]">
              Includes mandatory 8-point emergency safety screen before checkout.
            </p>
          </div>
        </div>
      </div>

      {/* Real Prescriptions & Follow-Up Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
            <div>
              {/* <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full">
                Recent Prescriptions &amp; Follow-Ups
              </span> */}
              <h3 className="font-serif text-2xl text-[#080331] font-normal mt-2">
                Active Medications &amp; Clinical Reviews
              </h3>
            </div>
            <Link
              href="/records"
              className="text-xs font-semibold text-[#4865ff] hover:underline inline-flex items-center gap-1"
            >
              <span>All Medical Records</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {dashboardLoading ? (
            <WarmSkeleton variant="lines" count={3} />
          ) : !latestRx && !latestConsult ? (
            <EmptyStateCard
              icon={<FileText className="w-6 h-6" />}
              title="No consultations or prescriptions yet"
              description="Once you complete your first remote consultation, signed e-prescriptions and follow-up eligibility will appear here."
              actionLabel="Book Consultation"
              actionHref="/book"
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {latestRx && (
                <div className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-[#080331] bg-white px-2 py-0.5 rounded border border-neutral-200">
                      RX-{String(latestRx.id).slice(0, 8).toUpperCase()}
                    </span>
                    <span className="text-[11px] font-semibold text-[#0f3e17] bg-[#e1f4df] px-2 py-0.5 rounded-full">
                      {latestRx.is_fulfilled ? 'Dispensed' : 'Active Rx'}
                    </span>
                  </div>
                  <div className="text-xs text-[#222326]">
                    <strong className="block text-sm font-serif text-[#080331]">
                      {Array.isArray(latestRx.items)
                        ? latestRx.items.map((it: any) => it.drug_name).join(', ')
                        : 'Electronic Prescription'}
                    </strong>
                    <span className="text-[#747679]">
                      Issued {new Date(latestRx.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <Link
                    href="/records"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0a3922] hover:underline"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>View &amp; Download Signed PDF</span>
                  </Link>
                </div>
              )}

              {latestConsult && (
                <div className="p-4 rounded-lg bg-[#e1f4df]/45 border border-[#b1dbb8] space-y-2.5 flex flex-col justify-between">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#0f3e17]">
                      <Sparkles className="w-3 h-3 text-[#31ce01]" />
                      <span>14-Day Follow-Up Eligible</span>
                    </div>
                    <strong className="block text-sm font-serif text-[#080331]">
                      Follow up with {latestConsult.doctor?.name || 'Your Clinician'}
                    </strong>
                    <p className="text-xs text-[#747679]">
                      Completed on {new Date(latestConsult.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Link
                    href={`/book?new=1&followup=1${
                      latestConsult.doctor_id || latestConsult.doctor?.id
                        ? `&doctorId=${encodeURIComponent(
                            latestConsult.doctor_id || latestConsult.doctor?.id,
                          )}`
                        : ''
                    }${
                      latestConsult.doctor?.doctor_profile?.specialty
                        ? `&specialty=${encodeURIComponent(
                            latestConsult.doctor.doctor_profile.specialty,
                          )}`
                        : ''
                    }`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0a3922] hover:underline"
                  >
                    <span>Book Follow-Up Visit</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Partner Pharmacy Card */}
        <div className="lg:col-span-4 bg-white rounded-xl p-6 border border-[#efeeeb] shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#31ce01]" />
              <span className="text-xs font-semibold uppercase tracking-wider text-[#080331]">
                Your Patient ID
              </span>
            </div>
            <div className="font-mono text-2xl font-bold text-[#080331] bg-[#f8f3eb] px-4 py-3 rounded-lg border border-neutral-200 text-center">
              {patientId || 'LOADING...'}
            </div>
            <p className="text-xs text-[#747679] leading-relaxed">
              Share this ID at any verified Manga Partner Pharmacy or Lab to pull your authorized prescriptions and lab orders.
            </p>
          </div>
          <Link
            href="/profile"
            className="text-xs font-semibold text-[#4865ff] hover:underline inline-flex items-center gap-1"
          >
            <span>Manage Bio-Data, Allergies &amp; Emergency Contact</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
