'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  BarChart3,
  FileWarning,
  Inbox,
  Lock,
  MapPin,
  Megaphone,
  Radio,
  ShieldCheck,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react';
import { 
  //PersistentEmergencyBar, 
  PortalAppShell 
} from '@manga/design-system';
import { PortalCapabilitiesSummary } from '@manga/portal-core/components/marketing/PortalCapabilitiesSummary';
import {
  AdminAuthSession,
  clearAdminSession,
  getAdminSession,
  logoutAdminSession,
} from '@/lib/api-client';
import { useAdminPreferences } from '@/components/AppProviders';
import { runAdminGlobalSearch } from '@/hooks/use-admin-queries';
import { getPortalUrl } from '@manga/portal-core/lib/domains';
import {
  hasAdminPermission,
  normalizeAdminRole,
  type AdminPermission,
} from '@manga/api-contract';

const ADMIN_NAV_TABS: Array<{
  label: string;
  href: string;
  aliases: string[];
  icon: React.ReactNode;
  requiredPermission: AdminPermission | AdminPermission[];
}> = [
  {
    label: 'Dashboard',
    href: '/live-ops',
    aliases: ['/', '/live-ops', '/admin', '/admin/live-ops'],
    icon: <Activity className="w-4 h-4" />,
    requiredPermission: 'dashboard:view_overview',
  },
  {
    label: 'Users & Onboarding',
    href: '/users',
    aliases: ['/users', '/admin/users'],
    icon: <Users className="w-4 h-4" />,
    requiredPermission: 'users:view_directory',
  },
  {
    label: 'Live Activity Feed',
    href: '/activity',
    aliases: ['/activity', '/admin/activity'],
    icon: <Radio className="w-4 h-4" />,
    requiredPermission: 'activity:view_stream',
  },
  {
    label: 'Vetting & Verification',
    href: '/verifications',
    aliases: ['/doctors', '/verifications', '/admin/verifications'],
    icon: <ShieldCheck className="w-4 h-4" />,
    requiredPermission: 'verifications:view_queue',
  },
  {
    label: 'Compliance & Audits',
    href: '/compliance',
    aliases: ['/redirects', '/compliance', '/admin/compliance'],
    icon: <FileWarning className="w-4 h-4" />,
    requiredPermission: ['compliance:view_emergency_logs', 'compliance:view_ndpr_audit_log'],
  },
  {
    label: 'Bookings Management',
    href: '/bookings',
    aliases: ['/bookings', '/admin/bookings', '/disputes', '/admin/disputes'],
    icon: <Wallet className="w-4 h-4" />,
    requiredPermission: ['bookings:view_all', 'bookings:view_disputes'],
  },
  {
    label: 'Support & Tickets',
    href: '/support',
    aliases: ['/support', '/admin/support'],
    icon: <Inbox className="w-4 h-4" />,
    requiredPermission: 'support:view_tickets',
  },
  {
    label: 'Locations & Lines',
    href: '/locations',
    aliases: ['/locations', '/admin/locations'],
    icon: <MapPin className="w-4 h-4" />,
    requiredPermission: 'locations:view_config',
  },
  {
    label: 'Communications',
    href: '/communications',
    aliases: ['/communications', '/admin/communications'],
    icon: <Megaphone className="w-4 h-4" />,
    requiredPermission: 'comms:view_history',
  },
  {
    label: 'Revenue & Analytics',
    href: '/analytics',
    aliases: ['/analytics', '/admin/analytics'],
    icon: <BarChart3 className="w-4 h-4" />,
    requiredPermission: ['analytics:view_usage_metrics', 'analytics:view_revenue_financials'],
  },
  {
    label: 'Team & Access',
    href: '/staff',
    aliases: ['/staff', '/admin/staff'],
    icon: <UserCog className="w-4 h-4" />,
    requiredPermission: 'team:view_staff',
  },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const { theme, toggleTheme, location, updateLocation } = useAdminPreferences();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const [rbacRole, setRbacRole] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<AdminAuthSession | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const isAuthRoute = pathname === '/auth' || pathname === '/admin/auth';

  useEffect(() => {
    const syncSession = () => {
      const session = getAdminSession();
      if (session?.access_token && session?.user) {
        const assignedRole =
          session.user.admin_profile?.rbac_role || session.user.rbac_role || 'OPS_DISPATCH';
        setActiveSession(session);
        setRbacRole(assignedRole);
      } else {
        setActiveSession(null);
        setRbacRole(null);
        if (!isAuthRoute) {
          router.replace('/auth');
        }
      }
      setAuthChecked(true);
    };

    syncSession();
    window.addEventListener('manga-admin-session-expired', syncSession);
    window.addEventListener('manga-admin-session-updated', syncSession);
    window.addEventListener('storage', syncSession);
    return () => {
      window.removeEventListener('manga-admin-session-expired', syncSession);
      window.removeEventListener('manga-admin-session-updated', syncSession);
      window.removeEventListener('storage', syncSession);
    };
  }, [pathname, isAuthRoute, router]);

  const handleLogout = async () => {
    await logoutAdminSession();
    clearAdminSession();
    setActiveSession(null);
    setRbacRole(null);
    router.replace('/auth');
  };

  // Focused unauthenticated header on /auth or while redirecting
  if (isAuthRoute || !authChecked || !activeSession) {
    return (
      <div className="min-h-screen flex flex-col bg-[var(--surface-canvas)]">
        {/* <header className="sticky top-0 z-40 bg-[#0a3922] text-white border-b border-[#0f3e17]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            <Link href="/auth" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-white text-[#0a3922] flex items-center justify-center font-serif text-lg font-bold">
                M
              </div>
              <div>
                <span className="font-serif text-xl tracking-tight text-white leading-none block">
                  MANGA
                </span>
                <span className="text-[9px] uppercase tracking-[0.14em] text-[#d2f2e3] font-semibold">
                  Admin Back Office
                </span>
              </div>
            </Link>

            <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-full border border-white/10 text-xs text-[#d2f2e3]">
              <Lock className="w-3.5 h-3.5" />
              <span>NDPR Audit Trail Active</span>
            </div>
          </div>
        </header> */}

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-16">
          {isAuthRoute ? (
            children
          ) : (
            <div className="max-w-3xl mx-auto my-8 space-y-8">
              <div className="max-w-md mx-auto bg-[var(--surface-paper)] rounded-3xl p-8 border border-[var(--border-mist)] shadow-md text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-[var(--surface-keylime)] text-[#0a3922] flex items-center justify-center mx-auto">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h2 className="font-serif text-2xl text-[var(--ink-deep)] font-normal">
                  Authentication Required
                </h2>
                <p className="text-xs text-[var(--ink-body-gray)]">
                  Sign in with an invited staff email to access the Admin Portal.
                </p>
                <Link
                  href="/auth"
                  className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-[#0a3922] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#0f3e17] transition"
                >
                  Proceed to Admin Sign In
                </Link>
              </div>
              <PortalCapabilitiesSummary portal="admin" compact />
            </div>
          )}
        </main>

        {/* <PersistentEmergencyBar
          position="bottom"
          message="Telehealth is for non-emergencies. Red-flag patients are automatically diverted to 112:"
          ambulanceNumber="112"
          lagosEmergencyNumber="767"
        /> */}
      </div>
    );
  }

  const normalizedRole = normalizeAdminRole(rbacRole);
  const visibleTabs = ADMIN_NAV_TABS.filter((tab) =>
    hasAdminPermission(normalizedRole, tab.requiredPermission, activeSession.user.permissions),
  );

  return (
    <PortalAppShell
      role="ADMIN"
      roleLabel="Admin Back Office"
      activePath={pathname}
      onNavigate={(href) => router.push(href)}
      onLogout={handleLogout}
      profileHref="/profile"
      settingsHref="/settings"
      location={location}
      onLocationChange={updateLocation}
      theme={theme}
      onThemeToggle={toggleTheme}
      onSearch={runAdminGlobalSearch}
      showLocationPicker={false}
      showHelpButton={false}
      showEmergencyBar={true}
      emergencyBarMessage="Manga Operations Monitor: Telehealth is for non-emergencies. Red-flag patients are automatically diverted to 112:"
      user={{
        name: activeSession.user.name || 'Admin Staff',
        publicId: activeSession.user.public_id,
        roleBadge: rbacRole || 'ADMIN',
        email: activeSession.user.email,
      }}
      navItems={visibleTabs}
      headerExtras={
        <div className="hidden xl:flex items-center gap-1.5 bg-[var(--surface-keylime)] px-3 py-1 rounded-full border border-[#b1dbb8] text-[11px] font-semibold text-[var(--ink-forest)]">
          <Lock className="w-3 h-3" />
          <span>NDPR Audit Active</span>
        </div>
      }
      footerLinks={[
        { label: 'Support Queue', href: getPortalUrl('help', '/', mounted) },
        { label: 'NDPR Legal Hub', href: getPortalUrl('legal', '/ndpr-privacy', mounted) },
        { label: 'Patients Portal', href: getPortalUrl('patient', '/', mounted) },
        { label: 'Doctors Portal', href: getPortalUrl('doctor', '/', mounted) },
        { label: 'Partners Portal', href: getPortalUrl('partner', '/', mounted) },
      ]}
    >
      {children}
    </PortalAppShell>
  );
}
