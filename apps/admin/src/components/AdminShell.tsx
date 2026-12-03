'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Lock, LogOut, ShieldCheck } from 'lucide-react';
import { PersistentEmergencyBar } from '@manga/design-system';
import { AdminAuthSession, getAdminSession, logoutAdminSession } from '@/lib/api-client';

const BASE_NAV_TABS = [
  { label: 'Live Ops', href: '/admin/live-ops', aliases: ['/', '/live-ops', '/admin', '/admin/live-ops'] },
  { label: 'Verifications', href: '/admin/verifications', aliases: ['/doctors', '/verifications', '/admin/verifications'] },
  { label: 'Compliance', href: '/admin/compliance', aliases: ['/redirects', '/compliance', '/admin/compliance'] },
  { label: 'Disputes', href: '/admin/disputes', aliases: ['/disputes', '/admin/disputes'] },
  { label: 'Analytics', href: '/admin/analytics', aliases: ['/analytics', '/admin/analytics'] },
  { label: 'Team & Access', href: '/admin/staff', aliases: ['/staff', '/admin/staff'], superAdminOnly: true },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const webOrigin = process.env.NEXT_PUBLIC_MARKETING_ORIGIN || 'http://localhost:3000';
  const [staffLabel, setStaffLabel] = useState('Staff Sign In');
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
        setStaffLabel(`${session.user.public_id} (${assignedRole})`);
      } else {
        setActiveSession(null);
        setRbacRole(null);
        setStaffLabel('Staff Sign In');
        if (!isAuthRoute) {
          router.replace('/auth');
        }
      }
      setAuthChecked(true);
    };

    syncSession();
    window.addEventListener('manga-admin-session-expired', syncSession);
    window.addEventListener('storage', syncSession);
    return () => {
      window.removeEventListener('manga-admin-session-expired', syncSession);
      window.removeEventListener('storage', syncSession);
    };
  }, [pathname, isAuthRoute, router]);

  const handleLogout = async () => {
    await logoutAdminSession();
    setActiveSession(null);
    setRbacRole(null);
    setStaffLabel('Staff Sign In');
    router.replace('/auth');
  };

  const visibleTabs = BASE_NAV_TABS.filter(
    (tab) => !tab.superAdminOnly || rbacRole === 'SUPER_ADMIN',
  );

  const canRenderProtectedContent = isAuthRoute || (authChecked && Boolean(activeSession));

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#0a3922] text-white border-b border-[#0f3e17]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href={activeSession ? '/admin/live-ops' : '/auth'} className="flex items-center gap-2.5">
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

            {activeSession && !isAuthRoute && (
              <nav className="hidden md:flex items-center gap-1 bg-white/10 p-1 rounded-full border border-white/10">
                {visibleTabs.map((tab) => {
                  const isActive = tab.aliases.includes(pathname || '/');
                  return (
                    <Link
                      key={tab.href}
                      href={tab.href}
                      className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                        isActive
                          ? 'bg-white text-[#0a3922] shadow-xs'
                          : 'text-white/80 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="hidden sm:flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-full border border-white/10 text-[#d2f2e3]">
              <Lock className="w-3.5 h-3.5" />
              <span>NDPR Audit Trail Active</span>
            </div>
            <Link
              href="/auth"
              className="bg-[#ff643b] px-3 py-1.5 rounded-full text-white font-mono font-bold hover:brightness-110 transition"
              title="Staff Authentication"
            >
              {staffLabel}
            </Link>
            {activeSession && (
              <button
                type="button"
                onClick={handleLogout}
                title="Sign Out"
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {canRenderProtectedContent ? (
          children
        ) : (
          <div className="max-w-md mx-auto my-12 bg-white rounded-3xl p-8 border border-[#efeeeb] shadow-[0_12px_28px_rgba(75,68,57,0.08)] text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#e1f4df] text-[#0a3922] flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="font-serif text-2xl text-[#080331] font-normal">
              Authentication Required
            </h2>
            <p className="text-xs text-[#747679]">
              Please sign in with an invited @mangahealthcare.com staff email and 6-digit OTP to access Admin Governance &amp; Live Ops.
            </p>
            <Link
              href="/auth"
              className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-[#0a3922] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#0f3e17] transition"
            >
              Proceed to Admin Sign In
            </Link>
          </div>
        )}
      </main>

      <footer className="max-w-7xl mx-auto w-full px-4 sm:px-6 pb-8 pt-4 border-t border-[#0f3e17]/10 text-xs text-[#747679] flex flex-wrap items-center justify-between gap-4">
        <span>Internal Governance Portal • admin.mangahealthcare.com</span>
        <div className="flex flex-wrap items-center gap-4 font-medium">
          <a href={`${webOrigin}/help`} className="hover:text-[#0a3922]">Support Queue (help)</a>
          <a href={`${webOrigin}/legal/ndpr-privacy`} className="hover:text-[#0a3922]">NDPR Legal Hub</a>
          <a href={webOrigin} className="hover:text-[#0a3922]">Patients Site</a>
          <a href={`${webOrigin}/doctor`} className="hover:text-[#0a3922]">Doctors Site</a>
          <a href={`${webOrigin}/partner`} className="hover:text-[#0a3922]">Partners Site</a>
        </div>
      </footer>

      <PersistentEmergencyBar
        position="bottom"
        message="Manga Operations Monitor: Telehealth is for non-emergencies. Red-flag patients are automatically diverted to 112:"
        ambulanceNumber="112"
        lagosEmergencyNumber="767"
      />
    </>
  );
}
