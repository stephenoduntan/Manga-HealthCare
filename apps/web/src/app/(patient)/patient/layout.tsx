'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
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
  getAuthSession,
  logoutAuthorizedSession,
  StoredAuthUser,
} from '@/lib/api-client';
import { usePortalPreferences } from '@/components/AppProviders';
import { PatientNotificationsBell } from '@/components/patient/PatientNotificationsBell';
import {
  runPortalGlobalSearch,
  submitPortalSupportTicket,
  useServiceLocations,
} from '@/hooks/use-portal-queries';

const PUBLIC_OR_AUTH_PATIENT_ROUTES = new Set(['/patient', '/patient/auth']);

export default function PatientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/patient/home';
  const router = useRouter();
  const { theme, toggleTheme, location, updateLocation } = usePortalPreferences();
  const [user, setUser] = useState<StoredAuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const { data: locData } = useServiceLocations(true);

  useEffect(() => {
    const sync = () => {
      const session = getAuthSession();
      setUser(session?.access_token && session?.user ? session.user : null);
      setAuthChecked(true);
    };
    sync();
    window.addEventListener('manga-web-session-updated', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('manga-web-session-updated', sync);
      window.removeEventListener('storage', sync);
    };
  }, [pathname]);

  const isBypassShell = PUBLIC_OR_AUTH_PATIENT_ROUTES.has(pathname);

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
    await logoutAuthorizedSession();
    clearAuthSession();
    router.replace('/patient/auth');
  };

  if (authChecked && !user && !pathname.startsWith('/patient/onboarding')) {
    return (
      <div className="min-h-screen bg-[var(--surface-canvas)] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[var(--surface-paper)] rounded-xl p-8 border border-[var(--border-mist)] text-center space-y-4">
          <h2 className="font-serif text-2xl text-[var(--ink-deep)] font-normal">
            Patient Sign-In Required
          </h2>
          <p className="text-xs text-[var(--ink-body-gray)]">
            Verify your identity via Email or Patient ID + 6-digit OTP to access your care workspace.
          </p>
          <button
            type="button"
            onClick={() => router.replace('/patient/auth')}
            className="px-6 py-3 rounded-full bg-[#0a3922] text-white text-xs font-semibold uppercase tracking-wider"
          >
            Go to Patient Sign In
          </button>
        </div>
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
      profileHref="/patient/profile"
      settingsHref="/patient/settings"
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
        { label: 'Dashboard', href: '/patient/home', icon: <Home className="w-4 h-4" /> },
        {
          label: 'Book Consultation',
          href: '/patient/book',
          aliases: ['/patient/triage'],
          icon: <Calendar className="w-4 h-4" />,
        },
        {
          label: 'Records & E-Rx',
          href: '/patient/records',
          icon: <FileText className="w-4 h-4" />,
        },
        {
          label: 'My Health Profile',
          href: '/patient/profile',
          icon: <User className="w-4 h-4" />,
        },
      ]}
      headerExtras={
        <>
          <button
            type="button"
            onClick={() => router.push('/patient/book')}
            className="hidden md:inline-flex items-center gap-1.5 bg-[#ff643b] text-white px-4 py-1.5 rounded-full text-xs font-semibold hover:brightness-105 transition"
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Talk to Doctor</span>
          </button>
          <PatientNotificationsBell enabled={Boolean(user)} />
        </>
      }
      footerLinks={[
        { label: 'NDPR Privacy', href: '/legal/ndpr-privacy' },
        { label: 'Telemedicine Consent', href: '/legal/telemedicine-consent' },
        { label: 'Help Center', href: '/help' },
      ]}
    >
      {children}
    </PortalAppShell>
  );
}
