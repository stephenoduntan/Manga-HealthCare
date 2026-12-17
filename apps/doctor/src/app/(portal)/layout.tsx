'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { 
  PortalAppShell, 
  //PersistentEmergencyBar 
} from '@manga/design-system';
import {
  Activity,
  Calendar,
  PauseCircle,
  PlayCircle,
  Stethoscope,
  Wallet,
} from 'lucide-react';
import { MarketingPageShell } from '@manga/portal-core/components/ecosystem/EcosystemChrome';
import {
  clearAuthSession,
  logoutAuthorizedSession,
} from '@manga/portal-core/lib/api-client';
import { usePortalSessionGuard } from '@manga/portal-core/hooks/use-portal-session-guard';
import { getPortalUrl } from '@manga/portal-core/lib/domains';
import { usePortalPreferences } from '@manga/portal-core/components/AppProviders';
import { DoctorNotificationsBell } from '@manga/portal-core/components/doctor/DoctorNotificationsBell';
import {
  runPortalGlobalSearch,
  submitPortalSupportTicket,
  useDoctorProfile,
  useToggleDoctorLiveStatus,
} from '@manga/portal-core/hooks/use-portal-queries';

const PUBLIC_DOCTOR_ROUTES = new Set([
  '/',
  '/features',
  '/how-it-works',
  '/requirements',
  '/specialties',
  '/earnings',
  '/faq',
  '/pricing',
  '/getting-started',
  '/about',
  '/careers',
  '/contact',
]);

export default function DoctorLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/dashboard';
  const router = useRouter();
  const qc = useQueryClient();
  const { theme, toggleTheme, location, updateLocation } = usePortalPreferences();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isPublicPage =
    PUBLIC_DOCTOR_ROUTES.has(pathname) ||
    pathname.startsWith('/features/') ||
    pathname.startsWith('/specialties/');
  const isAuthPage = pathname.startsWith('/auth');
  const isOnboardingPage = pathname.startsWith('/onboarding');
  const isPortalWorkspace = !isPublicPage && !isAuthPage && !isOnboardingPage;
  const isProtectedRoute = !isPublicPage && !isAuthPage;

  const { user, authChecked } = usePortalSessionGuard('DOCTOR', isProtectedRoute, '/auth');

  const { data: doctorProfile } = useDoctorProfile(Boolean(user) && isPortalWorkspace);
  const toggleLiveStatus = useToggleDoctorLiveStatus();

  if (isPublicPage) {
    return <MarketingPageShell activeSurface="doctor">{children}</MarketingPageShell>;
  }

  if (isAuthPage) {
    return (
      <div className="min-h-screen bg-[var(--surface-canvas)] flex flex-col pb-16">
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8">
          {children}
        </main>
        {/* <PersistentEmergencyBar
          position="bottom"
          message="Doctor Workspace Notice: In case of acute decompensation during a call, trigger emergency 112 dispatch immediately:"
        /> */}
      </div>
    );
  }

  const handleLogout = async () => {
    qc.clear();
    await logoutAuthorizedSession();
    clearAuthSession();
    window.location.replace('/auth');
  };

  if (!authChecked || !user) {
    return (
      <div className="min-h-screen bg-[var(--surface-canvas)] flex items-center justify-center p-6">
        {authChecked && (
          <div className="max-w-md w-full bg-[var(--surface-paper)] rounded-3xl p-8 border border-[var(--border-mist)] text-center space-y-4">
            <h2 className="font-serif text-2xl text-[var(--ink-deep)] font-normal">
              Clinician Sign-In Required
            </h2>
            <p className="text-xs text-[var(--ink-body-gray)]">
              Sign in with your clinical Email, Doctor ID (DOC-XXXX), or Locum ID (LOC-XXXX) + OTP.
            </p>
            <button
              type="button"
              onClick={() => window.location.replace('/auth')}
              className="px-6 py-3 rounded-full bg-[#0a3922] text-white text-xs font-semibold uppercase tracking-wider"
            >
              Go to Clinician Sign In
            </button>
          </div>
        )}
      </div>
    );
  }

  if (isOnboardingPage) {
    return (
      <div className="min-h-screen bg-[var(--surface-canvas)] flex flex-col pb-16">
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8">
          {children}
        </main>
        {/* <PersistentEmergencyBar
          position="bottom"
          message="Doctor Workspace Notice: In case of acute decompensation during a call, trigger emergency 112 dispatch immediately:"
        /> */}
      </div>
    );
  }

  const verStatus =
    doctorProfile?.verification_status ||
    user?.doctor_profile?.verification_status ||
    user?.verification_status ||
    'PENDING';
  const consultationsPaused = Boolean(
    doctorProfile?.consultations_paused ??
      doctorProfile?.doctor_profile?.availability_schedule?.consultations_paused,
  );

  return (
    <PortalAppShell
      role="DOCTOR"
      roleLabel="Clinician Workspace"
      activePath={pathname}
      onNavigate={(href) => router.push(href)}
      onLogout={handleLogout}
      profileHref="/profile"
      settingsHref="/settings"
      location={location}
      onLocationChange={updateLocation}
      showLocationPicker={false}
      theme={theme}
      onThemeToggle={toggleTheme}
      onSearch={runPortalGlobalSearch}
      onSubmitSupportTicket={submitPortalSupportTicket}
      showEmergencyBar={true}
      emergencyBarMessage="Clinician Workspace: In acute patient decompensation during a call, trigger immediate emergency 112 escalation:"
      user={{
        name: user?.name || 'Clinician Account',
        publicId: user?.public_id || 'DOC-PENDING',
        roleBadge: user?.role || 'DOCTOR',
        email: user?.email,
      }}
      navItems={[
        {
          label: 'Dashboard',
          href: '/dashboard',
          icon: <Activity className="w-4 h-4" />,
        },
        {
          label: 'Consultations',
          href: '/consultations',
          icon: <Stethoscope className="w-4 h-4" />,
        },
        {
          label: 'Schedule & Slots',
          href: '/schedule',
          icon: <Calendar className="w-4 h-4" />,
        },
        {
          label: 'Earnings',
          href: '/ledger',
          icon: <Wallet className="w-4 h-4" />,
        },
      ]}
      headerExtras={
        <>
          <button
            type="button"
            role="switch"
            aria-checked={consultationsPaused}
            aria-label="Pause Consultation"
            disabled={toggleLiveStatus.isPending}
            onClick={() =>
              toggleLiveStatus.mutate({
                consultations_paused: !consultationsPaused,
                is_online: consultationsPaused,
              })
            }
            title={
              consultationsPaused
                ? 'Consultations paused — patients cannot book you until resumed'
                : 'Available for bookings — click to pause consultations'
            }
            className={`inline-flex items-center gap-2 text-[11px] font-semibold transition-colors ${
              consultationsPaused
                ? 'text-[#c23b18] dark:text-[#3b1c15]'
                : 'text-[#080331] dark:text-[#1e2636]'
            } disabled:opacity-60`}
          >
            {/* {consultationsPaused ? (
              <PauseCircle className="w-3.5 h-3.5 text-[#c23b18]" />
            ) : (
              <PlayCircle className="w-3.5 h-3.5 text-[#0a3922]" />
            )} */}
            <span className="hidden sm:inline">
              {consultationsPaused ? 'Consultations Paused' : 'Pause Consultation'}
            </span>
            <span
              className={`w-7 h-4 rounded-full p-0.5 flex items-center transition-colors ${
                consultationsPaused ? 'bg-[#d94826] justify-end' : 'bg-[#cbd5e1] justify-start'
              }`}
            >
              <span className="w-3 h-3 rounded-full bg-white shadow-sm" />
            </span>
          </button>
          <span
            className={`hidden md:inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold border ${
              verStatus === 'VERIFIED'
                ? 'bg-[var(--surface-keylime)] text-[var(--ink-forest)] border-[#b1dbb8]'
                : 'bg-[var(--surface-peach-wash)] text-[#ff643b] border-[#ff643b]/40'
            }`}
          >
            {verStatus}
          </span>
          <DoctorNotificationsBell enabled={Boolean(user)} />
        </>
      }
      footerLinks={[
        { label: 'Clinician Compliance', href: getPortalUrl('legal', '/clinician-compliance', mounted) },
        { label: 'Help Center', href: getPortalUrl('help', '/doctors', mounted) },
      ]}
    >
      {children}
    </PortalAppShell>
  );
}
