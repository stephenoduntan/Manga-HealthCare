'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { PortalAppShell, PersistentEmergencyBar } from '@manga/design-system';
import {
  Activity,
  Award,
  Calendar,
  Wallet,
  BadgeCheck,
} from 'lucide-react';
import { MarketingPageShell } from '../../../components/ecosystem/EcosystemChrome';
import {
  clearAuthSession,
  getAuthSession,
  logoutAuthorizedSession,
  StoredAuthUser,
} from '@/lib/api-client';
import { usePortalPreferences } from '@/components/AppProviders';
import { DoctorNotificationsBell } from '@/components/doctor/DoctorNotificationsBell';
import {
  runPortalGlobalSearch,
  submitPortalSupportTicket,
} from '@/hooks/use-portal-queries';

const PUBLIC_DOCTOR_ROUTES = new Set([
  '/doctor',
  '/doctor/features',
  '/doctor/how-it-works',
  '/doctor/pricing',
  '/doctor/getting-started',
  '/doctor/about',
  '/doctor/careers',
  '/doctor/contact',
]);

export default function DoctorLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/doctor/dashboard';
  const router = useRouter();
  const { theme, toggleTheme, location, updateLocation } = usePortalPreferences();
  const [user, setUser] = useState<StoredAuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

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

  if (PUBLIC_DOCTOR_ROUTES.has(pathname)) {
    return <MarketingPageShell activeSurface="doctor">{children}</MarketingPageShell>;
  }

  if (pathname === '/doctor/auth' || pathname.startsWith('/doctor/onboarding')) {
    return (
      <div className="min-h-screen bg-[var(--surface-canvas)] flex flex-col pb-16">
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8">
          {children}
        </main>
        <PersistentEmergencyBar
          position="bottom"
          message="Doctor Workspace Notice: In case of acute decompensation during a call, trigger emergency 112 dispatch immediately:"
        />
      </div>
    );
  }

  const handleLogout = async () => {
    await logoutAuthorizedSession();
    clearAuthSession();
    router.replace('/doctor/auth');
  };

  if (authChecked && !user) {
    return (
      <div className="min-h-screen bg-[var(--surface-canvas)] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[var(--surface-paper)] rounded-3xl p-8 border border-[var(--border-mist)] text-center space-y-4">
          <h2 className="font-serif text-2xl text-[var(--ink-deep)] font-normal">
            Clinician Sign-In Required
          </h2>
          <p className="text-xs text-[var(--ink-body-gray)]">
            Sign in with your clinical Email, Doctor ID (DOC-XXXX), or Locum ID (LOC-XXXX) + OTP.
          </p>
          <button
            type="button"
            onClick={() => router.replace('/doctor/auth')}
            className="px-6 py-3 rounded-full bg-[#0a3922] text-white text-xs font-semibold uppercase tracking-wider"
          >
            Go to Clinician Sign In
          </button>
        </div>
      </div>
    );
  }

  const verStatus =
    user?.doctor_profile?.verification_status || user?.verification_status || 'PENDING';

  return (
    <PortalAppShell
      role="DOCTOR"
      roleLabel="Clinician Workspace"
      activePath={pathname}
      onNavigate={(href) => router.push(href)}
      onLogout={handleLogout}
      profileHref="/doctor/profile"
      settingsHref="/doctor/settings"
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
          label: 'Dashboard & Queue',
          href: '/doctor/dashboard',
          icon: <Activity className="w-4 h-4" />,
        },
        {
          label: 'Schedule & Slots',
          href: '/doctor/schedule',
          icon: <Calendar className="w-4 h-4" />,
        },
        {
          label: 'Earnings',
          href: '/doctor/ledger',
          icon: <Wallet className="w-4 h-4" />,
        },
        {
          label: 'MDCN Credentials',
          href: '/doctor/onboarding/credentials',
          icon: <Award className="w-4 h-4" />,
        },
      ]}
      headerExtras={
        <>
          <span
            className={`hidden md:inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold border ${
              verStatus === 'VERIFIED'
                ? 'bg-[var(--surface-keylime)] text-[var(--ink-forest)] border-[#b1dbb8]'
                : 'bg-[var(--surface-peach-wash)] text-[#ff643b] border-[#ff643b]/40'
            }`}
          >
            {/*<BadgeCheck className="w-4 h-4"/>*/} {verStatus}
          </span>
          <DoctorNotificationsBell enabled={Boolean(user)} />
        </>
      }
      footerLinks={[
        { label: 'Clinician Compliance', href: '/legal/clinician-compliance' },
        { label: 'Help Center', href: '/help/doctors' },
      ]}
    >
      {children}
    </PortalAppShell>
  );
}
