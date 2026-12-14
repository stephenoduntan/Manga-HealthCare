'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { PortalAppShell, PersistentEmergencyBar } from '@manga/design-system';
import {
  Calendar,
  FileText,
  Home,
  Stethoscope,
  User,
} from 'lucide-react';
import {
  clearAuthSession,
  logoutAuthorizedSession,
} from '@manga/portal-core/lib/api-client';
import { usePortalSessionGuard } from '@manga/portal-core/hooks/use-portal-session-guard';
import { getPortalUrl } from '@manga/portal-core/lib/domains';
import { usePortalPreferences } from '@manga/portal-core/components/AppProviders';
import { PatientNotificationsBell } from '@manga/portal-core/components/patient/PatientNotificationsBell';
import {
  runPortalGlobalSearch,
  submitPortalSupportTicket,
  useServiceLocations,
} from '@manga/portal-core/hooks/use-portal-queries';

const PUBLIC_OR_AUTH_PATIENT_ROUTES = new Set(['/auth']);

export default function PatientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/home';
  const router = useRouter();
  const qc = useQueryClient();
  const { theme, toggleTheme, location, updateLocation } = usePortalPreferences();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const isBypassShell = PUBLIC_OR_AUTH_PATIENT_ROUTES.has(pathname);
  const { user, authChecked } = usePortalSessionGuard('PATIENT', !isBypassShell, '/auth');
  const { data: locData } = useServiceLocations(Boolean(user) && !isBypassShell);

  if (isBypassShell) {
    return (
      <div className="min-h-screen bg-[var(--surface-canvas)] flex flex-col pb-16">
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8">
          {children}
        </main>
        <PersistentEmergencyBar position="bottom" />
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
          <div className="max-w-md w-full bg-[var(--surface-paper)] rounded-xl p-8 border border-[var(--border-mist)] text-center space-y-4">
            <h2 className="font-serif text-2xl text-[var(--ink-deep)] font-normal">
              Patient Sign-In Required
            </h2>
            <p className="text-xs text-[var(--ink-body-gray)]">
              Verify your identity via Email or Patient ID + 6-digit OTP to access your care workspace.
            </p>
            <button
              type="button"
              onClick={() => window.location.replace('/auth')}
              className="px-6 py-3 rounded-full bg-[#0a3922] text-white text-xs font-semibold uppercase tracking-wider"
            >
              Go to Patient Sign In
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <PortalAppShell
      role="PATIENT"
      roleLabel="Patient Portal"
      activePath={pathname}
      onNavigate={(href) => router.push(href)}
      onLogout={handleLogout}
      profileHref="/profile"
      settingsHref="/settings"
      location={location}
      onLocationChange={updateLocation}
      availableLocations={locData?.locations}
      generalEmergencyFallback={locData?.general_emergency}
      theme={theme}
      onThemeToggle={toggleTheme}
      onSearch={runPortalGlobalSearch}
      onSubmitSupportTicket={submitPortalSupportTicket}
      showEmergencyBar={true}
      user={{
        name: user?.name || 'Patient Account',
        publicId: user?.public_id || 'PAT-UNVERIFIED',
        roleBadge: 'Patient',
        email: user?.email,
      }}
      navItems={[
        { label: 'Dashboard', href: '/home', icon: <Home className="w-4 h-4" /> },
        {
          label: 'Consultations',
          href: '/book',
          aliases: ['/triage', '/appointments'],
          icon: <Calendar className="w-4 h-4" />,
        },
        {
          label: 'Records & E-Rx',
          href: '/records',
          icon: <FileText className="w-4 h-4" />,
        },
        {
          label: 'My Health Profile',
          href: '/profile',
          icon: <User className="w-4 h-4" />,
        },
      ]}
      headerExtras={
        <>
          <button
            type="button"
            onClick={() => router.push('/book?new=1')}
            className="hidden md:inline-flex items-center gap-1.5 bg-[#ff643b] text-white px-4 py-1.5 rounded-full text-xs font-semibold hover:brightness-105 transition"
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Talk to Doctor</span>
          </button>
          <PatientNotificationsBell enabled={Boolean(user)} />
        </>
      }
      footerLinks={[
        { label: 'NDPR Privacy', href: getPortalUrl('legal', '/ndpr-privacy', mounted) },
        { label: 'Telemedicine Consent', href: getPortalUrl('legal', '/telemedicine-consent', mounted) },
        { label: 'Help Center', href: getPortalUrl('help', '/', mounted) },
      ]}
    >
      {children}
    </PortalAppShell>
  );
}
