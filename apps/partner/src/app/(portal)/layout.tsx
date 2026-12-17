'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  ChevronDown,
  LifeBuoy,
  LogOut,
  Moon,
  Search,
  Settings,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { MarketingPageShell } from '@manga/portal-core/components/ecosystem/EcosystemChrome';
import { PartnerPublicOnboardingContent } from '@manga/portal-core/components/marketing/PartnerPublicOnboardingContent';
import {
  clearAuthSession,
  logoutAuthorizedSession,
} from '@manga/portal-core/lib/api-client';
import { usePortalSessionGuard } from '@manga/portal-core/hooks/use-portal-session-guard';
import { usePortalPreferences } from '@manga/portal-core/components/AppProviders';
import { PartnerNotificationsBell } from '@manga/portal-core/components/partner/PartnerNotificationsBell';
import {
  runPortalGlobalSearch,
  submitPortalSupportTicket,
  usePartnerProfile,
} from '@manga/portal-core/hooks/use-portal-queries';

const PUBLIC_PARTNER_ROUTES = new Set([
  '/',
  '/features',
  '/how-it-works',
  '/pricing',
  '/getting-started',
  '/specialties',
  '/requirements',
  '/earnings',
  '/faq',
  '/compliance',
  '/about',
  '/careers',
  '/contact',
]);

export default function PartnerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/lookup';
  const router = useRouter();
  const qc = useQueryClient();
  const { theme, toggleTheme } = usePortalPreferences();

  const isPublicPage =
    PUBLIC_PARTNER_ROUTES.has(pathname) ||
    pathname.startsWith('/features/') ||
    pathname.startsWith('/specialties/');
  const isAuthPage = pathname.startsWith('/auth');
  const isOnboardingPage = pathname.startsWith('/onboarding');
  const isWorkspacePage = !isPublicPage && !isAuthPage && !isOnboardingPage;
  const isProtectedRoute = !isPublicPage && !isAuthPage && !isOnboardingPage;

  const { user, authChecked } = usePortalSessionGuard('PARTNER', isProtectedRoute, '/auth');

  const { data: partnerProfile } = usePartnerProfile(Boolean(user) && isWorkspacePage);

  // Header search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Profile dropdown & logout confirmation
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  // Help & Support modal
  const [helpOpen, setHelpOpen] = useState(false);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState('GENERAL');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketSubmitting, setTicketSubmitting] = useState(false);
  const [ticketFeedback, setTicketFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Cmd/Ctrl+K shortcut & click-outside handlers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setProfileMenuOpen(false);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, []);

  useEffect(() => {
    if (!searchQuery.trim() || !isWorkspacePage) {
      setSearchResults([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearchLoading(true);
      const hits = await runPortalGlobalSearch(searchQuery.trim());
      setSearchResults(hits);
      setSearchLoading(false);
      setSearchOpen(true);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery, isWorkspacePage]);

  const facilityName =
    partnerProfile?.partner_profile?.facility_name ||
    user?.partner_profile?.facility_name ||
    user?.name ||
    'Partner Facility';

  const initials = useMemo(() => {
    const parts = facilityName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'PF';
    if (parts.length === 1) return (parts[0] || 'PF').slice(0, 2).toUpperCase();
    return `${(parts[0] || 'P').charAt(0)}${(parts[parts.length - 1] || 'F').charAt(0)}`.toUpperCase();
  }, [facilityName]);

  if (isPublicPage) {
    return <MarketingPageShell activeSurface="partner">{children}</MarketingPageShell>;
  }

  if (isAuthPage) {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    qc.clear();
    await logoutAuthorizedSession();
    clearAuthSession();
    window.location.replace('/auth');
  };

  if (isOnboardingPage && !user) {
    return (
      <MarketingPageShell activeSurface="partner">
        <PartnerPublicOnboardingContent />
      </MarketingPageShell>
    );
  }

  if (!authChecked || !user) {
    return (
      <div className="min-h-screen bg-[var(--surface-canvas)] flex items-center justify-center p-6">
        {authChecked && (
          <div className="max-w-md w-full bg-[var(--surface-paper)] rounded-3xl p-8 border border-[var(--border-mist)] text-center space-y-4">
            <h2 className="font-serif text-2xl text-[var(--ink-deep)] font-normal">
              Partner Sign-In Required
            </h2>
            <p className="text-xs text-[var(--ink-body-gray)]">
              Sign in with your verified Partner ID (PRT-XXXX) or facility email + OTP to verify patient prescriptions and lab orders.
            </p>
            <button
              type="button"
              onClick={() => window.location.replace('/auth')}
              className="px-6 py-3 rounded-full bg-[#0a3922] text-white text-xs font-semibold uppercase tracking-wider"
            >
              Go to Partner Sign In
            </button>
          </div>
        )}
      </div>
    );
  }

  if (isOnboardingPage) {
    return (
      <div className="min-h-screen bg-[var(--surface-canvas)] flex flex-col">
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8">
          {children}
        </main>
      </div>
    );
  }

  const verStatus =
    partnerProfile?.verification_status ||
    user?.partner_profile?.verification_status ||
    user?.verification_status ||
    'PENDING';
  const publicId = partnerProfile?.public_id || user?.public_id || 'PRT-PENDING';

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketMessage.trim()) return;
    setTicketSubmitting(true);
    setTicketFeedback(null);
    const res = await submitPortalSupportTicket({
      subject: ticketSubject.trim(),
      category: ticketCategory,
      message: ticketMessage.trim(),
    });
    setTicketSubmitting(false);
    if (res.ok) {
      setTicketFeedback({
        ok: true,
        text: res.message || 'Support request submitted to Manga Operations.',
      });
      setTicketSubject('');
      setTicketMessage('');
    } else {
      setTicketFeedback({
        ok: false,
        text: res.message || 'Unable to submit support request.',
      });
    }
  };

  return (
    <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--ink-charcoal)] flex flex-col">
      {/* Header-Only Partner Navigation Bar (No Side Nav) */}
      <header className="sticky top-0 z-40 h-16 bg-[var(--surface-paper)]/95 backdrop-blur-md border-b border-[var(--border-mist)]">
        <div className="h-full max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
          {/* 1. Brand Logo */}
          <Link
            href="/lookup"
            className="flex items-center gap-2.5 shrink-0"
          >
            <div className="w-9 h-9 rounded-full bg-[#0a3922] text-[#e1f4df] flex items-center justify-center font-serif text-lg">
              M
            </div>
            <div className="hidden sm:block">
              <span className="font-serif text-lg tracking-tight text-[var(--ink-deep)] leading-none block">
                MANGA
              </span>
              <span className="text-[9px] uppercase tracking-[0.14em] text-[var(--ink-forest)] font-semibold block mt-0.5">
                Partner Network
              </span>
            </div>
          </Link>

          {/* 2. Global Search */}
          <div ref={searchRef} className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[var(--ink-body-gray)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => searchResults.length > 0 && setSearchOpen(true)}
              placeholder="Search Patient ID (PAT-XXXX) or settings... (Ctrl+K)"
              className="w-full h-9 pl-9 pr-3 text-xs rounded-full bg-[var(--surface-canvas)] border border-[var(--border-mist)] text-[var(--ink-deep)] focus:outline-none focus:border-[#4865ff]"
            />

            {searchOpen && (
              <div className="absolute left-0 right-0 top-11 z-50 rounded-2xl bg-[var(--surface-paper)] border border-[var(--border-mist)] shadow-xl overflow-hidden">
                {searchLoading ? (
                  <p className="p-3 text-xs text-[var(--ink-body-gray)]">Searching...</p>
                ) : searchResults.length === 0 ? (
                  <p className="p-3 text-xs text-[var(--ink-body-gray)]">No matching results found.</p>
                ) : (
                  <div className="divide-y divide-[var(--border-mist)] max-h-64 overflow-y-auto">
                    {searchResults.map((hit: any, idx: number) => (
                      <button
                        key={hit.id || idx}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          if (hit.href) router.push(hit.href);
                        }}
                        className="w-full px-4 py-2.5 text-left hover:bg-[var(--surface-canvas)] transition flex items-center justify-between gap-2"
                      >
                        <div>
                          <strong className="text-xs text-[var(--ink-deep)] block">
                            {hit.title || hit.label}
                          </strong>
                          {hit.subtitle && (
                            <span className="text-[11px] text-[var(--ink-body-gray)]">
                              {hit.subtitle}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-semibold uppercase text-[#4865ff]">
                          {hit.category || 'Go'}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 3. Right Header Controls: Verification, Notification, Help & Support, Theme, Profile Dropdown */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <span
              className={`hidden md:inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold border ${
                verStatus === 'VERIFIED'
                  ? 'bg-[var(--surface-keylime)] text-[var(--ink-forest)] border-[#b1dbb8]'
                  : verStatus === 'REJECTED'
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-[var(--surface-peach-wash)] text-[#ff643b] border-[#ff643b]/40'
              }`}
            >
              {verStatus}
            </span>

            <PartnerNotificationsBell enabled={Boolean(user)} />

            <button
              type="button"
              onClick={() => {
                setTicketFeedback(null);
                setHelpOpen(true);
              }}
              aria-label="Help and Support"
              title="Help & Support"
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-[var(--surface-canvas)] border border-[var(--border-mist)] text-xs font-semibold text-[var(--ink-deep)] hover:border-[#4865ff]/50 transition cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="9" />
                <path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3" />
                <circle cx="12" cy="17" r="0.6" fill="currentColor" />
              </svg>
              {/* <span className="hidden lg:inline">Help &amp; Support</span> */}
            </button>

            {/* <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Light/Dark Theme"
              title={theme === 'DARK' ? 'Switch to Warm Cream Light Mode' : 'Switch to Dark Mode'}
              className="w-9 h-9 rounded-full bg-[var(--surface-canvas)] border border-[var(--border-mist)] flex items-center justify-center text-[var(--ink-deep)] hover:border-[#4865ff]/50 transition cursor-pointer"
            >
              {theme === 'DARK' ? <Sun className="w-4 h-4 text-[#ff643b]" /> : <Moon className="w-4 h-4" />}
            </button> */}

            {/* Profile Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                aria-expanded={profileMenuOpen}
                aria-label="Partner Account Menu"
                className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-[var(--surface-canvas)] border border-[var(--border-mist)] hover:border-[#0a3922]/40 transition cursor-pointer"
              >
                <span className="w-7 h-7 rounded-full bg-[#0a3922] text-[#e1f4df] text-xs font-bold flex items-center justify-center">
                  {initials}
                </span>
                <div className="hidden xl:block text-left leading-tight">
                  <span className="text-xs font-semibold text-[var(--ink-deep)] block max-w-[130px] truncate">
                    {facilityName}
                  </span>
                  <span className="text-[10px] font-mono text-[var(--ink-body-gray)] block">
                    {publicId}
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--ink-body-gray)]" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 top-12 z-50 w-60 rounded-2xl bg-[var(--surface-paper)] border border-[var(--border-mist)] shadow-xl overflow-hidden py-1.5">
                  <div className="px-4 py-2.5 border-b border-[var(--border-mist)]">
                    <strong className="text-xs text-[var(--ink-deep)] block truncate">
                      {facilityName}
                    </strong>
                    <span className="text-[11px] font-mono text-[var(--ink-body-gray)] block">
                      {publicId} • {user?.email || 'Partner'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      router.push('/profile');
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-medium text-[var(--ink-deep)] hover:bg-[var(--surface-canvas)] flex items-center gap-2.5"
                  >
                    <UserCheck className="w-4 h-4 text-[#0a3922]" />
                    <span>Profile Details</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      router.push('/settings');
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-medium text-[var(--ink-deep)] hover:bg-[var(--surface-canvas)] flex items-center gap-2.5"
                  >
                    <Settings className="w-4 h-4 text-[#4865ff]" />
                    <span>Account Settings</span>
                  </button>

                  <div className="my-1 border-t border-[var(--border-mist)]" />

                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setLogoutConfirmOpen(true);
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#c93b18] hover:bg-[#ffede8]/60 flex items-center gap-2.5"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>

      {/* Logout Confirmation Modal */}
      {logoutConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Partner Sign Out"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[var(--surface-paper)] border border-[var(--border-mist)] shadow-2xl p-6 space-y-4">
            <div className="space-y-1.5">
              <h3 className="font-serif text-xl text-[var(--ink-deep)]">Confirm Sign Out</h3>
              <p className="text-xs text-[var(--ink-body-gray)] leading-relaxed">
                Are you sure you want to log out of your partner account?
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isLoggingOut}
                onClick={() => setLogoutConfirmOpen(false)}
                className="px-4 py-2 rounded-full border border-[var(--border-mist)] text-xs font-semibold text-[var(--ink-deep)] hover:bg-[var(--surface-canvas)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isLoggingOut}
                onClick={async () => {
                  setIsLoggingOut(true);
                  try {
                    await handleLogout();
                  } finally {
                    setIsLoggingOut(false);
                    setLogoutConfirmOpen(false);
                  }
                }}
                className="px-5 py-2 rounded-full bg-[#c93b18] text-white text-xs font-semibold hover:bg-[#a82c0e] disabled:opacity-50"
              >
                {isLoggingOut ? 'Signing out...' : 'Confirm Sign Out'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Help & Support Ticket Modal */}
      {helpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Partner Support Ticket Dialog"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-lg rounded-2xl bg-[var(--surface-paper)] border border-[var(--border-mist)] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-xl text-[var(--ink-deep)]">
                  Partner Help &amp; Support
                </h2>
                <p className="text-xs text-[var(--ink-body-gray)]">
                  Send an accreditation, fulfillment, or technical support ticket to Manga Operations.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label="Close support dialog"
                className="p-1.5 rounded-full hover:bg-[var(--surface-canvas)] text-[var(--ink-body-gray)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {ticketFeedback && (
              <div
                className={`p-3 rounded-xl text-xs border ${
                  ticketFeedback.ok
                    ? 'bg-[#e1f4df] border-[#b1dbb8] text-[#0f3e17]'
                    : 'bg-[#ffede8] border-[#ff643b]/40 text-[#c93b18]'
                }`}
              >
                {ticketFeedback.text}
              </div>
            )}

            <form onSubmit={handleSubmitTicket} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[var(--ink-deep)] mb-1">
                  Category
                </label>
                <select
                  value={ticketCategory}
                  onChange={(e) => setTicketCategory(e.target.value)}
                  className="w-full border border-[var(--border-mist)] rounded-xl px-3.5 py-2.5 bg-[var(--surface-canvas)]"
                >
                  <option value="GENERAL">General Partner Inquiry</option>
                  <option value="BILLING">Facility Accreditation / Vetting</option>
                  <option value="CLINICAL">Prescription / Lab Lookup Issue</option>
                  <option value="TECHNICAL">Technical Support</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--ink-deep)] mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  placeholder="Brief summary of your request"
                  className="w-full border border-[var(--border-mist)] rounded-xl px-3.5 py-2.5 bg-[var(--surface-canvas)]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--ink-deep)] mb-1">
                  Message
                </label>
                <textarea
                  rows={4}
                  required
                  value={ticketMessage}
                  onChange={(e) => setTicketMessage(e.target.value)}
                  placeholder="Describe your issue or include a Prescription / Patient reference..."
                  className="w-full border border-[var(--border-mist)] rounded-xl px-3.5 py-2.5 bg-[var(--surface-canvas)]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  className="px-4 py-2 rounded-full border border-[var(--border-mist)] text-xs font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={ticketSubmitting}
                  className="px-5 py-2 rounded-full bg-[#ff643b] text-white text-xs font-semibold hover:brightness-110 disabled:opacity-50"
                >
                  {ticketSubmitting ? 'Sending...' : 'Submit Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
