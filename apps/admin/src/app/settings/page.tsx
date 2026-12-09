'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { normalizeAdminRole, ADMIN_ROLE_METADATA } from '@manga/api-contract';
import {
  Sun,
  Moon,
  Bell,
  ShieldCheck,
  LogOut,
  ArrowRight,
  User,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { clearAdminSession, getAdminSession } from '@/lib/api-client';
import { useAdminPreferences } from '@/components/AppProviders';
import {
  useAdminMyProfile,
  useUpdateAdminNotifications,
} from '@/hooks/use-admin-queries';

const NOTIFICATION_CHANNELS = [
  {
    key: 'emergency_triage_alerts',
    label: 'Emergency Triage Red-Flag Alerts',
    description: 'Immediate alerts when a patient triggers any of the 8 clinical red-flag symptoms.',
    highPriorityRoles: ['SUPER_ADMIN', 'CLINICAL_DIRECTOR', 'OPS_MANAGER'],
  },
  {
    key: 'lobby_surge_alerts',
    label: 'Instant Lobby Queue & Surge Warnings',
    description: 'Notifies operations when waiting queue wait time crosses 7 minutes.',
    highPriorityRoles: ['SUPER_ADMIN', 'OPS_MANAGER', 'CLINICAL_DIRECTOR'],
  },
  {
    key: 'verification_queue_alerts',
    label: 'Clinician & Partner Verification Queue',
    description: 'Alerts when new Doctors, Locums, or Partner Pharmacies/Labs submit credentials.',
    highPriorityRoles: ['SUPER_ADMIN', 'CLINICAL_DIRECTOR', 'OPS_MANAGER'],
  },
  {
    key: 'support_ticket_alerts',
    label: 'Support & Help Ticket Inbox Alerts',
    description: 'Real-time notification when Patients, Doctors, or Partners submit a support ticket.',
    highPriorityRoles: ['SUPER_ADMIN', 'SUPPORT_AGENT', 'OPS_MANAGER', 'FINANCE_ADMIN'],
  },
  {
    key: 'payout_finance_alerts',
    label: 'Biweekly Payouts & Payment Disputes',
    description: 'Alerts for settlement batches (1st & 15th), Paystack webhooks, and refund disputes.',
    highPriorityRoles: ['SUPER_ADMIN', 'FINANCE_ADMIN'],
  },
  {
    key: 'compliance_audit_digests',
    label: 'NDPR Access & Regulatory Audit Digests',
    description: 'Compliance alerts for elevated PHI access logs and partner record lookups.',
    highPriorityRoles: ['SUPER_ADMIN', 'COMPLIANCE_AUDITOR', 'CLINICAL_DIRECTOR'],
  },
] as const;

export default function AdminAccountSettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useAdminPreferences();
  const { data: profile } = useAdminMyProfile();
  const updateNotifs = useUpdateAdminNotifications();

  const [sessionUser, setSessionUser] = useState<any>(null);
  const [notifPrefs, setNotifPrefs] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  useEffect(() => {
    setSessionUser(getAdminSession()?.user || null);
  }, []);

  useEffect(() => {
    if (profile?.notification_preferences) {
      setNotifPrefs(profile.notification_preferences);
    }
  }, [profile]);

  const rawRole =
    profile?.rbac_role ||
    sessionUser?.admin_profile?.rbac_role ||
    sessionUser?.rbac_role ||
    'OPS_MANAGER';
  const normalizedRole = normalizeAdminRole(rawRole);
  const roleMeta = ADMIN_ROLE_METADATA[normalizedRole];

  const handleToggleNotif = (key: string) => {
    setNotifPrefs((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSaveNotifications = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const res: any = await updateNotifs.mutateAsync(notifPrefs);
      setFeedback({
        type: 'success',
        message: res?.message || 'Operational notification settings saved.',
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to save notification settings.',
      });
    }
  };

  const handleLogout = () => {
    clearAdminSession();
    router.push('/auth');
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            Workspace Controls &amp; Alerts
          </span>
          <h1 className="font-serif text-3xl text-[#080331] font-normal mt-2">
            Account Settings
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            Customize role-based operational notifications, clinical display lighting, and active session security.
          </p>
        </div>

        <Link
          href="/profile"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#f8f3eb] border border-[#efeeeb] text-xs font-semibold text-[#080331] hover:bg-neutral-200 transition shrink-0"
        >
          <User className="w-3.5 h-3.5" />
          <span>View Profile Details</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-[#e1f4df] border-[#b1dbb8] text-[#0f3e17]'
              : 'bg-[#ffede8] border-[#ff643b]/40 text-[#c93b18]'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span className="font-medium">{feedback.message}</span>
        </div>
      )}

      {/* Operational Notifications Form */}
      <form
        onSubmit={handleSaveNotifications}
        className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-4">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#0a3922]" />
            <div>
              <h2 className="font-serif text-2xl text-[#080331] font-normal">
                Operational Notifications ({roleMeta?.shortLabel || normalizedRole})
              </h2>
              <p className="text-xs text-[#747679]">
                Channels tagged &ldquo;Role Priority&rdquo; are strongly recommended for your assigned role ({normalizedRole}).
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={updateNotifs.isPending}
            className="bg-[#0a3922] text-white px-5 py-2.5 rounded-full text-xs font-semibold hover:bg-[#0f3e17] transition disabled:opacity-50"
          >
            {updateNotifs.isPending ? 'Saving...' : 'Save Notification Settings'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {NOTIFICATION_CHANNELS.map((ch) => {
            const checked = Boolean(notifPrefs[ch.key]);
            const isRecommended = (ch.highPriorityRoles as readonly string[]).includes(normalizedRole);
            return (
              <label
                key={ch.key}
                className={`p-4 rounded-2xl border flex items-start justify-between gap-3 cursor-pointer transition ${
                  checked
                    ? 'bg-[#e1f4df]/45 border-[#b1dbb8]'
                    : 'bg-[#f8f3eb]/40 border-[#efeeeb]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <strong className="text-[#080331]">{ch.label}</strong>
                    {isRecommended && (
                      <span className="text-[10px] font-semibold bg-[#ffede8] text-[#ff643b] px-2 py-0.5 rounded-full border border-[#ff643b]/30">
                        Role Priority
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#747679] leading-relaxed">{ch.description}</p>
                </div>

                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => handleToggleNotif(ch.key)}
                  className="mt-1 w-4 h-4 accent-[#0a3922] shrink-0"
                />
              </label>
            );
          })}
        </div>
      </form>

      {/* Theme Control + Session */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-[#efeeeb] shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            {theme === 'DARK' ? (
              <Moon className="w-5 h-5 text-[#4865ff]" />
            ) : (
              <Sun className="w-5 h-5 text-[#ff643b]" />
            )}
            <h2 className="font-serif text-xl text-[#080331] font-normal">Display Theme Control</h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setTheme('LIGHT');
                setFeedback({
                  type: 'success',
                  message: 'Switched Admin console to Warm Clinical Light Mode.',
                });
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
                setFeedback({
                  type: 'success',
                  message: 'Switched Admin console to Dark Clinical Night Mode.',
                });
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
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0f3e17]">
              <ShieldCheck className="w-4 h-4" />
              <span>Authenticated Admin Staff Session</span>
            </div>
            <p className="text-sm font-medium text-[#080331]">
              {profile?.name || sessionUser?.name || 'Operations Admin'} •{' '}
              <span className="font-mono text-xs text-[#4865ff]">
                {profile?.public_id || sessionUser?.public_id || 'ADM-STAFF'}
              </span>
            </p>
            <p className="text-xs text-[#747679]">
              {profile?.email || sessionUser?.email || 'No email'} • Access Role:{' '}
              <strong>{normalizedRole}</strong>
            </p>
          </div>

          <div className="flex justify-end">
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
    </div>
  );
}
