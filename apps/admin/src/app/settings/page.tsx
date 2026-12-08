'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Sun, Moon, MapPin, ShieldCheck, LogOut, ArrowRight } from 'lucide-react';
import { clearAdminSession, getAdminSession } from '@/lib/api-client';
import { useAdminPreferences } from '@/components/AppProviders';

export default function AdminSettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useAdminPreferences();
  const [adminUser, setAdminUser] = useState<any>(null);
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setAdminUser(getAdminSession()?.user || null);
  }, []);

  const handleLogout = () => {
    clearAdminSession();
    router.push('/auth');
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-2">
        <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
          Admin Operations • Preferences
        </span>
        <h1 className="font-serif text-3xl text-[#080331] font-normal mt-2">
          Control Center Preferences &amp; Session
        </h1>
        <p className="text-xs sm:text-sm text-[#747679]">
          Configure clinical display lighting and manage your staff credential session.
        </p>
      </div>

      {savedNotice && (
        <div className="p-3.5 rounded-2xl bg-[#e1f4df] border border-[#b1dbb8] text-xs font-medium text-[#0f3e17]">
          {savedNotice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-[#efeeeb] shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            {theme === 'DARK' ? (
              <Moon className="w-5 h-5 text-[#4865ff]" />
            ) : (
              <Sun className="w-5 h-5 text-[#ff643b]" />
            )}
            <h2 className="font-serif text-xl text-[#080331]">Display Theme</h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setTheme('LIGHT');
                setSavedNotice('Switched Admin console to Warm Clinical Light Mode.');
              }}
              className={`p-4 rounded-2xl border text-left transition ${
                theme === 'LIGHT'
                  ? 'border-[#0a3922] bg-[#e1f4df]/50'
                  : 'border-[#efeeeb] bg-[#f8f3eb]/40'
              }`}
            >
              <Sun className="w-4 h-4 text-[#ff643b] mb-2" />
              <strong className="text-xs text-[#080331] block">Light Mode</strong>
              <span className="text-[11px] text-[#747679]">Warm clinical daytime</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTheme('DARK');
                setSavedNotice('Switched Admin console to Dark Clinical Night Mode.');
              }}
              className={`p-4 rounded-2xl border text-left transition ${
                theme === 'DARK'
                  ? 'border-[#4865ff] bg-[#ebf0f8]'
                  : 'border-[#efeeeb] bg-[#f8f3eb]/40'
              }`}
            >
              <Moon className="w-4 h-4 text-[#4865ff] mb-2" />
              <strong className="text-xs text-[#080331] block">Dark Clinical</strong>
              <span className="text-[11px] text-[#747679]">Low-glare overnight ops</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-[#efeeeb] shadow-xs flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#0a3922]" />
              <h2 className="font-serif text-xl text-[#080331]">
                Service Locations &amp; Emergency Lines
              </h2>
            </div>
            <p className="text-xs text-[#747679] leading-relaxed">
              Add states, toggle location availability across Patient/Doctor/Partner portals, and configure custom or fallback emergency &amp; ambulance dispatch numbers.
            </p>
          </div>

          <div>
            <Link
              href="/locations"
              className="inline-flex items-center gap-2 bg-[#0a3922] text-white px-5 py-2.5 rounded-full text-xs font-semibold hover:bg-[#0f3e17] transition"
            >
              <span>Open Locations &amp; Emergency Lines Config</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0f3e17]">
            <ShieldCheck className="w-4 h-4" />
            <span>Authenticated Admin Staff Session</span>
          </div>
          <p className="text-sm font-medium text-[#080331]">
            {adminUser?.name || 'Operations Admin'} •{' '}
            <span className="font-mono text-xs text-[#4865ff]">
              {adminUser?.public_id || 'ADM-STAFF'}
            </span>
          </p>
          <p className="text-xs text-[#747679]">
            {adminUser?.email || 'No email'} • Access Tier:{' '}
            {adminUser?.admin_profile?.rbac_role || adminUser?.staff_role || adminUser?.role || 'ADMIN'}
          </p>
        </div>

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
  );
}
