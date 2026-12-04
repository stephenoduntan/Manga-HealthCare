'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { PortalAppShell } from '@manga/design-system';
import { Building2, Search, Settings } from 'lucide-react';
import { MarketingPageShell } from '../../../components/ecosystem/EcosystemChrome';
import {
  clearAuthSession,
  getAuthSession,
  logoutAuthorizedSession,
  StoredAuthUser,
} from '@/lib/api-client';
import { usePortalPreferences } from '@/components/AppProviders';
import {
  runPortalGlobalSearch,
  submitPortalSupportTicket,
} from '@/hooks/use-portal-queries';

const PUBLIC_PARTNER_ROUTES = new Set([
  '/partner',
  '/partner/features',
  '/partner/how-it-works',
  '/partner/pricing',
  '/partner/getting-started',
  '/partner/about',
  '/partner/careers',
  '/partner/contact',
]);

export default function PartnerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/partner/lookup';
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

  if (PUBLIC_PARTNER_ROUTES.has(pathname)) {
    return <MarketingPageShell activeSurface="partner">{children}</MarketingPageShell>;
  }

  if (pathname === '/partner/auth') {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    await logoutAuthorizedSession();
    clearAuthSession();
    router.replace('/partner/auth');
  };

  if (authChecked && !user) {
    return (
      <div className="min-h-screen bg-[var(--surface-canvas)] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[var(--surface-paper)] rounded-3xl p-8 border border-[var(--border-mist)] text-center space-y-4">
          <h2 className="font-serif text-2xl text-[var(--ink-deep)] font-normal">
            Partner Sign-In Required
          </h2>
          <p className="text-xs text-[var(--ink-body-gray)]">
            Sign in with your verified Partner ID (PRT-XXXX) or facility email + OTP to look up patient prescriptions and lab orders.
          </p>
          <button
            type="button"
            onClick={() => router.replace('/partner/auth')}
            className="px-6 py-3 rounded-full bg-[#0a3922] text-white text-xs font-semibold uppercase tracking-wider"
          >
            Go to Partner Sign In
          </button>
        </div>
      </div>
    );
  }

  const verStatus =
    user?.partner_profile?.verification_status || user?.verification_status || 'PENDING';

  return (
    <PortalAppShell
      role="PARTNER"
      roleLabel="Partner Network"
      activePath={pathname}
      onNavigate={(href) => router.push(href)}
      onLogout={handleLogout}
      profileHref="/partner/onboarding"
      settingsHref="/partner/settings"
      location={location}
      onLocationChange={updateLocation}
      theme={theme}
      onThemeToggle={toggleTheme}
      onSearch={runPortalGlobalSearch}
      onSubmitSupportTicket={submitPortalSupportTicket}
      showEmergencyBar={false}
      user={{
        name: user?.partner_profile?.facility_name || user?.name || 'Partner Facility',
        publicId: user?.public_id || 'PRT-PENDING',
        roleBadge: user?.partner_profile?.facility_type || 'PARTNER',
        email: user?.email,
      }}
      navItems={[
        {
          label: 'Patient ID Lookup',
          href: '/partner/lookup',
          icon: <Search className="w-4 h-4" />,
        },
        {
          label: 'Facility Accreditation',
          href: '/partner/onboarding',
          icon: <Building2 className="w-4 h-4" />,
        },
        {
          label: 'Account Settings',
          href: '/partner/settings',
          icon: <Settings className="w-4 h-4" />,
        },
      ]}
      headerExtras={
        <span
          className={`hidden md:inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold border ${
            verStatus === 'VERIFIED'
              ? 'bg-[var(--surface-keylime)] text-[var(--ink-forest)] border-[#b1dbb8]'
              : 'bg-[var(--surface-peach-wash)] text-[#ff643b] border-[#ff643b]/40'
          }`}
        >
          Facility: {verStatus}
        </span>
      }
      footerLinks={[
        { label: 'NDPR Partner Rules', href: '/legal/ndpr-privacy' },
        { label: 'Help Center', href: '/help/partners' },
      ]}
    >
      {children}
    </PortalAppShell>
  );
}
