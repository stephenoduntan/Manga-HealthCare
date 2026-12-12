'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NIGERIA_LOCATIONS, getEmergencyHotlineForState } from '../tokens/locations';
import { PersistentEmergencyBar } from './PersistentEmergencyBar';

export type PortalRoleType = 'PATIENT' | 'DOCTOR' | 'PARTNER' | 'ADMIN';

export interface PortalNavItem {
  label: string;
  href: string;
  aliases?: string[];
  badge?: string | number;
  icon?: React.ReactNode;
}

export interface PortalUserSummary {
  name: string;
  publicId: string;
  roleBadge: string;
  email?: string;
}

export interface PortalSearchHit {
  id: string;
  title: string;
  subtitle?: string;
  category: string;
  href: string;
}

export interface PortalBreadcrumb {
  label: string;
  href?: string;
}

export interface PortalAppShellProps {
  role: PortalRoleType;
  roleLabel: string;
  navItems: PortalNavItem[];
  activePath: string;
  user: PortalUserSummary;
  onNavigate: (href: string) => void;
  onLogout: () => void | Promise<void>;
  profileHref: string;
  settingsHref: string;
  location: { state: string; city: string };
  onLocationChange: (loc: { state: string; city: string }) => void | Promise<void>;
  theme: 'LIGHT' | 'DARK';
  onThemeToggle: () => void;
  onSearch?: (query: string) => Promise<PortalSearchHit[]>;
  onSubmitSupportTicket?: (payload: {
    subject: string;
    category: string;
    message: string;
  }) => Promise<{ ok: boolean; message?: string }>;
  helpUrl?: string;
  showEmergencyBar?: boolean;
  showLocationPicker?: boolean;
  showHelpButton?: boolean;
  availableLocations?: Array<{
    state: string;
    cities: string[];
    effective_emergency_number?: string;
    effective_ambulance_number?: string;
  }>;
  generalEmergencyFallback?: {
    emergency_number?: string;
    ambulance_number?: string;
  };
  emergencyBarMessage?: string;
  breadcrumbs?: PortalBreadcrumb[];
  headerExtras?: React.ReactNode;
  footerLinks?: Array<{ label: string; href: string }>;
  children: React.ReactNode;
}

export function PortalAppShell({
  role,
  roleLabel,
  navItems,
  activePath,
  user,
  onNavigate,
  onLogout,
  profileHref,
  settingsHref,
  location,
  onLocationChange,
  theme,
  onThemeToggle,
  onSearch,
  onSubmitSupportTicket,
  helpUrl = 'https://help.mangahealthcare.com',
  showEmergencyBar = false,
  showLocationPicker = true,
  showHelpButton = true,
  availableLocations,
  generalEmergencyFallback,
  emergencyBarMessage,
  breadcrumbs,
  headerExtras,
  footerLinks,
  children,
}: PortalAppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [locationMenuOpen, setLocationMenuOpen] = useState(false);
  const [helpDrawerOpen, setHelpDrawerOpen] = useState(false);

  // Location picker drafts
  const [draftState, setDraftState] = useState(location.state || 'Lagos');
  const [draftCity, setDraftCity] = useState(location.city || 'Lagos');
  const [savingLocation, setSavingLocation] = useState(false);

  // Global search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PortalSearchHit[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Support ticket state
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState('GENERAL');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketStatus, setTicketStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [ticketSubmitting, setTicketSubmitting] = useState(false);

  const locationOptions = useMemo(() => {
    if (Array.isArray(availableLocations) && availableLocations.length > 0) {
      return availableLocations.map((l) => ({
        state: l.state,
        cities: Array.isArray(l.cities) && l.cities.length > 0 ? l.cities : [l.state],
        effective_emergency_number: l.effective_emergency_number,
        effective_ambulance_number: l.effective_ambulance_number,
      }));
    }
    return NIGERIA_LOCATIONS.map((l) => ({
      state: l.state,
      cities: [...l.cities],
      effective_emergency_number: undefined,
      effective_ambulance_number: undefined,
    }));
  }, [availableLocations]);

  const hotline = useMemo(() => {
    const base = getEmergencyHotlineForState(location.state);
    const matched = locationOptions.find(
      (l) => l.state.toLowerCase() === (location.state || 'Lagos').toLowerCase(),
    );
    const fallbackEmerg = generalEmergencyFallback?.emergency_number || base.primary;
    const fallbackAmb = generalEmergencyFallback?.ambulance_number || base.secondaryNumber;
    return {
      ...base,
      state: matched?.state || base.state,
      primary: matched?.effective_emergency_number || fallbackEmerg,
      secondaryNumber: matched?.effective_ambulance_number || fallbackAmb,
    };
  }, [location.state, locationOptions, generalEmergencyFallback]);

  useEffect(() => {
    setDraftState(location.state || 'Lagos');
    setDraftCity(location.city || 'Lagos');
  }, [location.state, location.city]);

  // Default expanded on screens >= 1600px, collapsed on smaller screens
  useEffect(() => {
    setSidebarCollapsed(window.innerWidth < 1600);
  }, []);

  // Cmd/Ctrl + K focus shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setProfileMenuOpen(false);
        setLocationMenuOpen(false);
        setHelpDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Debounced search
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q || !onSearch) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }

    setSearchLoading(true);
    const timer = window.setTimeout(() => {
      void onSearch(q)
        .then((hits) => {
          setSearchResults(Array.isArray(hits) ? hits : []);
        })
        .catch(() => {
          setSearchResults([]);
        })
        .finally(() => setSearchLoading(false));
    }, 250);

    return () => window.clearTimeout(timer);
  }, [searchQuery, onSearch]);

  const initials = useMemo(() => {
    const parts = (user.name || 'U').trim().split(/\s+/).filter(Boolean);
    const first = parts[0] || 'U';
    if (parts.length <= 1) return first.slice(0, 2).toUpperCase();
    const last = parts[parts.length - 1] || first;
    return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
  }, [user.name]);

  const selectedStateCities = useMemo(() => {
    const found = locationOptions.find(
      (l) => l.state.toLowerCase() === draftState.toLowerCase(),
    );
    return found?.cities || [draftState];
  }, [draftState, locationOptions]);

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLocation(true);
    await onLocationChange({ state: draftState, city: draftCity });
    setSavingLocation(false);
    setLocationMenuOpen(false);
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSubmitSupportTicket || !ticketSubject.trim() || !ticketMessage.trim()) return;
    setTicketSubmitting(true);
    setTicketStatus(null);
    const res = await onSubmitSupportTicket({
      subject: ticketSubject.trim(),
      category: ticketCategory,
      message: ticketMessage.trim(),
    });
    setTicketSubmitting(false);
    if (res.ok) {
      setTicketStatus({
        ok: true,
        text: res.message || 'Support ticket submitted to Manga Operations.',
      });
      setTicketSubject('');
      setTicketMessage('');
    } else {
      setTicketStatus({
        ok: false,
        text: res.message || 'Unable to submit support ticket.',
      });
    }
  };

  const isActiveNav = (item: PortalNavItem) => {
    if (activePath === item.href) return true;
    if (item.aliases?.includes(activePath)) return true;
    if (item.href !== '/' && activePath.startsWith(`${item.href}/`)) return true;
    return false;
  };

  const compact = sidebarCollapsed;

  return (
    <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--ink-charcoal)]">
      {/* Fixed Left Navigation (Always visible; Expanded >= 1600px by default, Collapsed < 1600px) */}
      <aside
        aria-label="Primary Sidebar Navigation"
        className={`fixed top-0 left-0 bottom-0 z-40 h-screen bg-[var(--surface-sidebar)] text-[var(--ink-charcoal)] border-r border-[var(--border-mist)] transition-all duration-200 flex flex-col ${
          compact ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        {/* 1. Logo Mark & Brand Text */}
        <div
          className={`h-16 flex items-center shrink-0 ${
            compact ? 'justify-center px-2' : 'justify-start px-4'
          }`}
        >
          <button
            type="button"
            onClick={() => onNavigate(navItems[0]?.href || '/')}
            title={compact ? `MANGA • ${roleLabel}` : undefined}
            className={`flex items-center gap-2.5 text-left min-w-0 cursor-pointer ${
              compact ? 'justify-center' : ''
            }`}
          >
            <div className="w-9 h-9 rounded-full bg-[#0a3922] text-[#e1f4df] flex items-center justify-center font-serif text-lg shrink-0">
              M
            </div>
            {!compact && (
              <div className="min-w-0">
                <span className="font-serif text-lg tracking-tight text-[var(--ink-deep)] leading-none block truncate">
                  MANGA
                </span>
                <span className="text-[9px] uppercase tracking-[0.14em] text-[var(--ink-forest)] font-semibold block truncate mt-0.5">
                  {roleLabel}
                </span>
              </div>
            )}
          </button>
        </div>

        {/* 2. Navigation Items */}
        <nav
          aria-label="Portal Navigation"
          className={`flex-1 overflow-y-auto py-4 space-y-1.5 ${compact ? 'px-2' : 'px-3'}`}
        >
          {navItems.map((item) => {
            const active = isActiveNav(item);
            return (
              <button
                key={item.href}
                type="button"
                onClick={() => onNavigate(item.href)}
                title={item.label}
                aria-label={item.label}
                className={
                  compact
                    ? `relative w-11 h-11 mx-auto flex items-center justify-center rounded-xl transition cursor-pointer ${
                        active
                          ? 'bg-[#0a3922] text-white shadow-xs'
                          : 'text-[var(--ink-body-gray)] hover:bg-[var(--surface-canvas)] hover:text-[var(--ink-deep)]'
                      }`
                    : `relative w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'bg-[var(--surface-canvas)] text-[var(--ink-deep)] shadow-xs border border-[var(--border-mist)]'
                          : 'text-[var(--ink-body-gray)] hover:bg-[var(--surface-canvas)] hover:text-[var(--ink-deep)]'
                      }`
                }
              >
                {!compact && active && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#0a3922]" />
                )}
                <div className={`flex items-center min-w-0 ${compact ? 'justify-center' : 'gap-2.5 pl-1'}`}>
                  <span
                    className={`w-4 h-4 shrink-0 flex items-center justify-center ${
                      !compact && active ? 'text-[#0a3922]' : ''
                    }`}
                  >
                    {item.icon || (
                      <span
                        className={`w-2 h-2 rounded-full ${
                          active ? 'bg-[#31ce01]' : 'bg-current opacity-40'
                        }`}
                      />
                    )}
                  </span>
                  {!compact && <span className="truncate">{item.label}</span>}
                </div>
                {!compact && item.badge !== undefined && (
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                      active ? 'bg-[#0a3922] text-white' : 'bg-[var(--surface-keylime)] text-[var(--ink-forest)]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* 3. Bottom Controls: Collapse/Expand Toggle & Account Profile Button (Drop-Side Menu) */}
        <div className="p-2.5 border-t border-[var(--border-mist)] space-y-2 shrink-0">
          {role === 'PATIENT' && !compact && (
            <a
              href={`tel:${hotline.primary}`}
              className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--surface-peach-wash)] border border-[#ff643b]/30 text-[11px] font-semibold text-[#ff643b] no-underline hover:brightness-95 transition"
            >
              <span>Emergency ({hotline.state})</span>
              <span className="font-mono font-bold">Call {hotline.primary}</span>
            </a>
          )}

          <button
            type="button"
            onClick={() => setSidebarCollapsed((v) => !v)}
            title={compact ? 'Expand navigation' : 'Collapse navigation'}
            aria-label={compact ? 'Expand navigation' : 'Collapse navigation'}
            className={`flex items-center rounded-xl text-xs font-medium text-[var(--ink-body-gray)] hover:text-[var(--ink-deep)] hover:bg-[var(--surface-canvas)] transition cursor-pointer ${
              compact ? 'w-11 h-10 mx-auto justify-center' : 'w-full gap-2 px-3 py-2'
            }`}
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {compact ? (
                <>
                  <path d="M6 17l5-5-5-5" />
                  <path d="M13 17l5-5-5-5" />
                </>
              ) : (
                <>
                  <path d="M11 17l-5-5 5-5" />
                  <path d="M18 17l-5-5 5-5" />
                </>
              )}
            </svg>
            {!compact && <span>Collapse nav</span>}
          </button>

          {/* Account Profile Parent + Drop-Side Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileMenuOpen((v) => !v)}
              title={compact ? `${user.name} (${user.publicId})` : undefined}
              aria-expanded={profileMenuOpen}
              className={
                compact
                  ? 'w-11 h-11 mx-auto flex items-center justify-center rounded-2xl bg-[var(--surface-canvas)] border border-[var(--border-mist)] hover:border-[#0a3922]/40 transition cursor-pointer'
                  : 'w-full flex items-center gap-2.5 p-2 rounded-2xl bg-[var(--surface-canvas)] border border-[var(--border-mist)] hover:border-[#0a3922]/40 transition text-left cursor-pointer'
              }
            >
              <div className="w-8 h-8 rounded-full bg-[var(--surface-keylime)] text-[var(--ink-forest)] flex items-center justify-center font-bold text-xs shrink-0 border border-[#b1dbb8]">
                {initials}
              </div>
              {!compact && (
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[var(--ink-deep)] truncate leading-tight">
                    {user.name}
                  </p>
                  <p className="text-[10px] font-mono text-[var(--ink-body-gray)] truncate">
                    {user.publicId} • {user.roleBadge}
                  </p>
                </div>
              )}
              {!compact && (
                <svg className="w-3.5 h-3.5 text-[var(--ink-body-gray)] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 18l6-6-6-6" />
                </svg>
              )}
            </button>

            {profileMenuOpen && (
              <div
                className="absolute left-full ml-2 bottom-0 z-50 w-56 rounded-2xl bg-[var(--surface-paper)] border border-[var(--border-mist)] shadow-xl p-2 space-y-1"
                role="menu"
              >
                <div className="px-3 py-2 border-b border-[var(--border-mist)]">
                  <p className="text-xs font-semibold text-[var(--ink-deep)] truncate">{user.name}</p>
                  <p className="text-[10px] font-mono text-[var(--ink-body-gray)] truncate">
                    {user.publicId} • {user.roleBadge}
                  </p>
                  {user.email && (
                    <p className="text-[10px] text-[var(--ink-body-gray)] truncate mt-0.5">
                      {user.email}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onNavigate(profileHref);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-[var(--ink-charcoal)] hover:bg-[var(--surface-canvas)] transition cursor-pointer"
                >
                  Profile Details
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onNavigate(settingsHref);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-[var(--ink-charcoal)] hover:bg-[var(--surface-canvas)] transition cursor-pointer"
                >
                  Account Settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    setLogoutConfirmOpen(true);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#ff643b] hover:bg-[var(--surface-peach-wash)] transition cursor-pointer"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Right Main Column Offset by Fixed Navigation Width */}
      <div
        className={`flex-1 flex flex-col min-w-0 min-h-screen transition-all duration-200 ${
          compact ? 'pl-[72px]' : 'pl-[248px]'
        }`}
      >
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-[var(--surface-paper)]/95 backdrop-blur-md border-b border-[var(--border-mist)] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">

            {/* Global Contextual Search */}
            <div className="relative flex-1 max-w-md">
              <div className="relative flex items-center">
                <svg
                  className="w-4 h-4 text-[var(--ink-body-gray)] absolute left-3 pointer-events-none"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder={
                    role === 'ADMIN'
                      ? 'Search users (PAT/DOC/PRT), bookings, logs... (Ctrl+K)'
                      : role === 'PARTNER'
                      ? 'Search Patient ID (PAT-XXXX) or prescription... (Ctrl+K)'
                      : role === 'DOCTOR'
                      ? 'Search patients, encounters, medications... (Ctrl+K)'
                      : 'Search doctors, bookings, prescriptions... (Ctrl+K)'
                  }
                  className="w-full text-xs rounded-full border border-[var(--border-mist)] bg-[var(--surface-canvas)] pl-9 pr-14 py-2 text-[var(--ink-deep)] focus:outline-none focus:border-[#4865ff]"
                />
                <span className="hidden sm:inline-block absolute right-3 text-[10px] font-mono text-[var(--ink-body-gray)] border border-[var(--border-mist)] px-1.5 py-0.5 rounded">
                  ⌘K
                </span>
              </div>

              {searchOpen && searchQuery.trim().length > 0 && (
                <div className="absolute top-11 left-0 right-0 z-50 rounded-2xl bg-[var(--surface-paper)] border border-[var(--border-mist)] shadow-xl p-2 max-h-80 overflow-y-auto">
                  <div className="flex items-center justify-between px-2 py-1 text-[10px] uppercase font-semibold text-[var(--ink-body-gray)]">
                    <span>Search Results</span>
                    <button
                      type="button"
                      onClick={() => setSearchOpen(false)}
                      className="text-[11px] hover:text-[var(--ink-deep)]"
                    >
                      Close
                    </button>
                  </div>
                  {searchLoading ? (
                    <p className="p-3 text-xs text-[var(--ink-body-gray)]">Searching...</p>
                  ) : searchResults.length === 0 ? (
                    <p className="p-3 text-xs text-[var(--ink-body-gray)]">
                      No matching records found for &ldquo;{searchQuery}&rdquo;.
                    </p>
                  ) : (
                    searchResults.map((hit) => (
                      <button
                        key={hit.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          setSearchQuery('');
                          onNavigate(hit.href);
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-[var(--surface-canvas)] transition flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--ink-deep)] truncate">
                            {hit.title}
                          </p>
                          {hit.subtitle && (
                            <p className="text-[11px] text-[var(--ink-body-gray)] truncate">
                              {hit.subtitle}
                            </p>
                          )}
                        </div>
                        <span className="text-[10px] font-mono bg-[var(--surface-cloud)] text-[#4865ff] px-2 py-0.5 rounded-full shrink-0">
                          {hit.category}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Utility Controls: Location, Theme, Help, Extras */}
          <div className="flex items-center gap-2 relative shrink-0">
            {headerExtras}

            {/* Location Config Popover */}
            {showLocationPicker && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setLocationMenuOpen((v) => !v)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--surface-canvas)] border border-[var(--border-mist)] text-xs font-medium text-[var(--ink-deep)] hover:border-[#4865ff]/40 transition"
                  title="Configure active state/city for emergency routing & local facilities"
                >
                  <svg className="w-3.5 h-3.5 text-[#ff643b]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 21s-6-5.686-6-10a6 6 0 1112 0c0 4.314-6 10-6 10z" />
                    <circle cx="12" cy="11" r="2.5" />
                  </svg>
                  <span className="hidden sm:inline truncate max-w-[130px]">
                    {location.city}, {location.state}
                  </span>
                </button>

                {locationMenuOpen && (
                  <form
                    onSubmit={handleSaveLocation}
                    className="absolute right-0 top-11 z-50 w-72 rounded-2xl bg-[var(--surface-paper)] border border-[var(--border-mist)] shadow-xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[var(--ink-deep)]">
                        Location Configuration
                      </span>
                      <button
                        type="button"
                        onClick={() => setLocationMenuOpen(false)}
                        className="text-xs text-[var(--ink-body-gray)]"
                      >
                        ✕
                      </button>
                    </div>
                    <p className="text-[11px] text-[var(--ink-body-gray)]">
                      Updates regional emergency dispatch numbers and nearest facilities.
                    </p>
                    <div>
                      <label className="block text-[10px] uppercase font-semibold text-[var(--ink-body-gray)] mb-1">
                        Nigerian State
                      </label>
                      <select
                        value={draftState}
                        onChange={(e) => {
                          const nextState = e.target.value;
                          setDraftState(nextState);
                          const match = locationOptions.find((l) => l.state === nextState);
                          setDraftCity(match?.cities[0] || nextState);
                        }}
                        className="w-full text-xs rounded-xl border border-[var(--border-mist)] px-3 py-2"
                      >
                        {locationOptions.map((loc) => (
                          <option key={loc.state} value={loc.state}>
                            {loc.state}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-semibold text-[var(--ink-body-gray)] mb-1">
                        City / Area
                      </label>
                      <select
                        value={draftCity}
                        onChange={(e) => setDraftCity(e.target.value)}
                        className="w-full text-xs rounded-xl border border-[var(--border-mist)] px-3 py-2"
                      >
                        {selectedStateCities.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="submit"
                      disabled={savingLocation}
                      className="w-full py-2 rounded-full bg-[#0a3922] text-white text-xs font-semibold hover:bg-[#0f3e17] transition disabled:opacity-50"
                    >
                      {savingLocation ? 'Saving...' : 'Save Location'}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Light/Dark Theme Toggle */}
            {/* <button
              type="button"
              onClick={onThemeToggle}
              title={theme === 'DARK' ? 'Switch to Warm Clinical Light Mode' : 'Switch to Dark Clinical Mode'}
              aria-label="Toggle Light/Dark Clinical Theme"
              className="p-2 rounded-full bg-[var(--surface-canvas)] border border-[var(--border-mist)] text-[var(--ink-deep)] hover:border-[#4865ff]/40 transition"
            >
              {theme === 'DARK' ? (
                <svg className="w-4 h-4 text-[#ffca00]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
                </svg>
              ) : (
                <svg className="w-4 h-4 text-[#080331]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 12.79A9 9 0 1111.21 3a7 7 0 009.79 9.79z" />
                </svg>
              )}
            </button> */}

            {/* Help & Support Drawer Trigger */}
            {showHelpButton && (
              <button
                type="button"
                onClick={() => setHelpDrawerOpen(true)}
                title="Help & Support"
                aria-label="Open Help & Support drawer"
                className="p-2 rounded-full bg-[var(--surface-canvas)] border border-[var(--border-mist)] text-[var(--ink-deep)] hover:border-[#4865ff]/40 transition cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3" />
                  <circle cx="12" cy="17" r="0.6" fill="currentColor" />
                </svg>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Workspace Body */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
          {breadcrumbs && breadcrumbs.length > 0 && (
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[var(--ink-body-gray)]">
              {breadcrumbs.map((bc, idx) => (
                <React.Fragment key={bc.label}>
                  {idx > 0 && <span>/</span>}
                  {bc.href ? (
                    <button
                      type="button"
                      onClick={() => onNavigate(bc.href!)}
                      className="hover:text-[var(--ink-deep)] transition"
                    >
                      {bc.label}
                    </button>
                  ) : (
                    <span className="font-semibold text-[var(--ink-deep)]">{bc.label}</span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          )}

          {children}
        </main>

        {/* Portal Footer */}
        <footer className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 border-t border-[var(--border-mist)] text-xs text-[var(--ink-body-gray)] flex flex-wrap items-center justify-between gap-3">
          <span>Manga Healthcare • {roleLabel}</span>
          {/* {footerLinks && footerLinks.length > 0 && (
            <div className="flex flex-wrap items-center gap-4">
              {footerLinks.map((fl) => (
                <a key={fl.href} href={fl.href} className="hover:text-[var(--ink-deep)] transition">
                  {fl.label}
                </a>
              ))}
            </div>
          )} */}
        </footer>
      </div>

      {/* Help & Support Slide-Over Drawer */}
      {helpDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setHelpDrawerOpen(false)}
          />
          <aside className="relative z-10 w-full max-w-md bg-[var(--surface-paper)] border-l border-[var(--border-mist)] h-full overflow-y-auto p-6 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border-mist)]">
              <div>
                <h2 className="font-serif text-2xl text-[var(--ink-deep)] font-normal">
                  Help &amp; Clinical Support
                </h2>
                <p className="text-xs text-[var(--ink-body-gray)]">
                  Active Region: {location.city}, {location.state}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHelpDrawerOpen(false)}
                className="p-2 rounded-full hover:bg-[var(--surface-canvas)] text-[var(--ink-body-gray)]"
              >
                ✕
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--surface-peach-wash)] border border-[#ff643b]/30 space-y-2 text-xs">
              <p className="font-semibold text-[#ff643b]">
                Emergency Ambulance Dispatch ({hotline.state})
              </p>
              <div className="flex gap-2">
                <a
                  href={`tel:${hotline.primary}`}
                  className="px-4 py-2 rounded-full bg-[#ff643b] text-white font-semibold no-underline"
                >
                  Call {hotline.primary}
                </a>
                {hotline.secondaryNumber !== hotline.primary && (
                  <a
                    href={`tel:${hotline.secondaryNumber}`}
                    className="px-4 py-2 rounded-full bg-[var(--surface-paper)] text-[#ff643b] border border-[#ff643b]/30 font-semibold no-underline"
                  >
                    {hotline.secondaryLabel}: {hotline.secondaryNumber}
                  </a>
                )}
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <a
                href={helpUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between p-3.5 rounded-2xl bg-[var(--surface-canvas)] border border-[var(--border-mist)] font-semibold text-[var(--ink-deep)] no-underline hover:border-[#4865ff]/40"
              >
                <span>Browse Knowledge Base</span>
                <span>→</span>
              </a>
            </div>

            {onSubmitSupportTicket && (
              <form onSubmit={handleSubmitTicket} className="space-y-3 pt-2 border-t border-[var(--border-mist)]">
                <h3 className="font-serif text-lg text-[var(--ink-deep)] font-normal">
                  Submit Operations Support Ticket
                </h3>
                <div>
                  <label className="block text-[10px] uppercase font-semibold text-[var(--ink-body-gray)] mb-1">
                    Category
                  </label>
                  <select
                    value={ticketCategory}
                    onChange={(e) => setTicketCategory(e.target.value)}
                    className="w-full text-xs rounded-xl border border-[var(--border-mist)] px-3 py-2"
                  >
                    <option value="GENERAL">General Inquiry</option>
                    <option value="BILLING">Payment / Paystack Refund</option>
                    <option value="CLINICAL">Consultation / Clinician Issue</option>
                    <option value="TECHNICAL">Video / Audio / Account Issue</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-semibold text-[var(--ink-body-gray)] mb-1">
                    Subject *
                  </label>
                  <input
                    type="text"
                    required
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    placeholder="Short summary of your issue"
                    className="w-full text-xs rounded-xl border border-[var(--border-mist)] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-semibold text-[var(--ink-body-gray)] mb-1">
                    Details *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={ticketMessage}
                    onChange={(e) => setTicketMessage(e.target.value)}
                    placeholder="Include booking ID or steps so our ops team can resolve quickly..."
                    className="w-full text-xs rounded-xl border border-[var(--border-mist)] px-3 py-2"
                  />
                </div>
                {ticketStatus && (
                  <div
                    className={`p-3 rounded-xl text-xs ${
                      ticketStatus.ok
                        ? 'bg-[var(--surface-keylime)] text-[var(--ink-forest)]'
                        : 'bg-[var(--surface-peach-wash)] text-[#ff643b]'
                    }`}
                  >
                    {ticketStatus.text}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={ticketSubmitting}
                  className="w-full py-2.5 rounded-full bg-[#0a3922] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#0f3e17] disabled:opacity-50"
                >
                  {ticketSubmitting ? 'Submitting...' : 'Send Support Request'}
                </button>
              </form>
            )}
          </aside>
        </div>
      )}

      {logoutConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Logout"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[var(--surface-paper)] border border-[var(--border-mist)] shadow-2xl p-6 space-y-4">
            <div className="space-y-1.5">
              <h3 className="font-serif text-xl text-[var(--ink-deep)]">Confirm Sign Out</h3>
              <p className="text-xs text-[var(--ink-body-gray)] leading-relaxed">
                Are you sure you want to log out of your account? You will need to sign in again with OTP to resume.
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
                    await onLogout();
                  } finally {
                    setIsLoggingOut(false);
                    setLogoutConfirmOpen(false);
                  }
                }}
                className="px-5 py-2 rounded-full bg-[#c93b18] text-white text-xs font-semibold hover:bg-[#a82c0e] disabled:opacity-50"
              >
                {isLoggingOut ? 'Signing out...' : 'Confirm Logout'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEmergencyBar && (
        <PersistentEmergencyBar
          position="bottom"
          message={
            emergencyBarMessage ||
            `Manga Telehealth (${hotline.state}): Strictly non-emergency. For acute crisis or chest pain, tap to call:`
          }
          ambulanceNumber={hotline.primary}
          lagosEmergencyNumber={hotline.secondaryNumber}
        />
      )}
    </div>
  );
}

export const PortalShell = PortalAppShell;
