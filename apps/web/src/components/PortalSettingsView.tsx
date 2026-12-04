'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { NIGERIA_LOCATIONS, getEmergencyHotlineForState } from '@manga/design-system';
import {
  Sun,
  Moon,
  MapPin,
  ShieldCheck,
  UserCheck,
  LogOut,
  ArrowRight,
  PhoneCall,
} from 'lucide-react';
import { clearAuthSession, getAuthSession } from '@/lib/api-client';
import { usePortalPreferences } from '@/components/AppProviders';

interface PortalSettingsViewProps {
  portalLabel: string;
  profileHref: string;
  profileCtaLabel: string;
  loginHref: string;
}

export function PortalSettingsView({
  portalLabel,
  profileHref,
  profileCtaLabel,
  loginHref,
}: PortalSettingsViewProps) {
  const router = useRouter();
  const { theme, setTheme, location, updateLocation } = usePortalPreferences();
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [selectedState, setSelectedState] = useState(location.state || 'Lagos');
  const [selectedCity, setSelectedCity] = useState(location.city || 'Lagos');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setSessionUser(getAuthSession()?.user || null);
  }, []);

  useEffect(() => {
    setSelectedState(location.state || 'Lagos');
    setSelectedCity(location.city || 'Lagos');
  }, [location]);

  const activeStateObj =
    NIGERIA_LOCATIONS.find((s) => s.state === selectedState) || NIGERIA_LOCATIONS[0];
  const emergencyHotline = getEmergencyHotlineForState(selectedState);

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateLocation({ state: selectedState, city: selectedCity });
    setSavedNotice(`Location preference saved: ${selectedCity}, ${selectedState}.`);
  };

  const handleLogout = () => {
    clearAuthSession();
    router.push(loginHref);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-2">
        <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
          {portalLabel} • Account Settings
        </span>
        <h1 className="font-serif text-3xl text-[#080331] font-normal mt-2">
          Workspace Preferences &amp; Security
        </h1>
        <p className="text-xs sm:text-sm text-[#747679]">
          Configure clinical display lighting, regional emergency routing, and manage your active session.
        </p>
      </div>

      {savedNotice && (
        <div className="p-3.5 rounded-2xl bg-[#e1f4df] border border-[#b1dbb8] text-xs font-medium text-[#0f3e17]">
          {savedNotice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Theme Selector */}
        <div className="bg-white rounded-3xl p-6 border border-[#efeeeb] shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            {theme === 'DARK' ? (
              <Moon className="w-5 h-5 text-[#4865ff]" />
            ) : (
              <Sun className="w-5 h-5 text-[#ff643b]" />
            )}
            <h2 className="font-serif text-xl text-[#080331]">Clinical Theme Mode</h2>
          </div>
          <p className="text-xs text-[#747679]">
            Switch between Warm Cream daylight mode and Deep Slate low-glare night mode. Your selection is synced across logins.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                setTheme('LIGHT');
                setSavedNotice('Switched to Warm Clinical Light Mode.');
              }}
              className={`p-4 rounded-2xl border text-left transition ${
                theme === 'LIGHT'
                  ? 'border-[#0a3922] bg-[#e1f4df]/50'
                  : 'border-[#efeeeb] bg-[#f8f3eb]/40 hover:bg-[#f8f3eb]'
              }`}
            >
              <Sun className="w-4 h-4 text-[#ff643b] mb-2" />
              <strong className="text-xs text-[#080331] block">Light (Warm Cream)</strong>
              <span className="text-[11px] text-[#747679]">Standard daytime readability</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTheme('DARK');
                setSavedNotice('Switched to Deep Slate Night Mode.');
              }}
              className={`p-4 rounded-2xl border text-left transition ${
                theme === 'DARK'
                  ? 'border-[#4865ff] bg-[#ebf0f8]'
                  : 'border-[#efeeeb] bg-[#f8f3eb]/40 hover:bg-[#f8f3eb]'
              }`}
            >
              <Moon className="w-4 h-4 text-[#4865ff] mb-2" />
              <strong className="text-xs text-[#080331] block">Dark Clinical</strong>
              <span className="text-[11px] text-[#747679]">Reduced evening screen glare</span>
            </button>
          </div>
        </div>

        {/* Regional Location Configurator */}
        <form
          onSubmit={handleSaveLocation}
          className="bg-white rounded-3xl p-6 border border-[#efeeeb] shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#0a3922]" />
            <h2 className="font-serif text-xl text-[#080331]">Location &amp; Emergency Routing</h2>
          </div>
          <p className="text-xs text-[#747679]">
            Used to display regional emergency hotlines and surface nearby verified pharmacies and diagnostic labs.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#747679] mb-1">
                State / FCT
              </label>
              <select
                value={selectedState}
                onChange={(e) => {
                  const nextState = e.target.value;
                  setSelectedState(nextState);
                  const found = NIGERIA_LOCATIONS.find((s) => s.state === nextState);
                  if (found && found.cities.length > 0) {
                    setSelectedCity(found.cities[0] ?? nextState);
                  }
                }}
                className="w-full text-xs border border-neutral-200 rounded-xl px-3 py-2.5 bg-white"
              >
                {NIGERIA_LOCATIONS.map((item) => (
                  <option key={item.state} value={item.state}>
                    {item.state}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#747679] mb-1">
                City / LGA
              </label>
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full text-xs border border-neutral-200 rounded-xl px-3 py-2.5 bg-white"
              >
                {(activeStateObj?.cities || [selectedState]).map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#ffede8]/60 border border-[#ff643b]/30 text-xs flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[#080331]">
              <PhoneCall className="w-3.5 h-3.5 text-[#ff643b]" />
              Local Emergency Desk ({selectedState}):
            </span>
            <strong className="font-mono text-[#ff643b]">
              {emergencyHotline.primary} • {emergencyHotline.secondaryLabel}: {emergencyHotline.secondaryNumber}
            </strong>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-[#0a3922] text-white px-5 py-2.5 rounded-full text-xs font-semibold hover:bg-[#0f3e17] transition"
            >
              Save Location Preference
            </button>
          </div>
        </form>
      </div>

      {/* Identity & Session Controls */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0f3e17]">
            <ShieldCheck className="w-4 h-4" />
            <span>Authenticated Account Identity</span>
          </div>
          <p className="text-sm font-medium text-[#080331]">
            {sessionUser?.name || 'Authenticated Member'} •{' '}
            <span className="font-mono text-xs text-[#4865ff]">
              {sessionUser?.public_id || 'N/A'}
            </span>
          </p>
          <p className="text-xs text-[#747679]">
            {sessionUser?.email || 'No email on session'} • Role: {sessionUser?.role || portalLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={profileHref}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-[#efeeeb] bg-[#f8f3eb] text-xs font-semibold text-[#080331] hover:bg-neutral-200 transition"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>{profileCtaLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#ffede8] border border-[#ff643b]/40 text-xs font-semibold text-[#c93b18] hover:brightness-95 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
