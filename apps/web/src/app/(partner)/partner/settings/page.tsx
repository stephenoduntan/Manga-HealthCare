'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ExternalLink,
  Laptop,
  LifeBuoy,
  LogOut,
  Mail,
  Moon,
  Send,
  ShieldAlert,
  Smartphone,
  Sun,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  clearAuthSession,
  getAuthSession,
  logoutAuthorizedSession,
} from '@/lib/api-client';
import { usePortalPreferences } from '@/components/AppProviders';
import {
  submitPortalSupportTicket,
  useConfirmDeleteAccount,
  useDeactivateAccount,
  useMySupportTickets,
  usePatientSessions,
  useRequestDeleteOtp,
  useRevokeOtherSessions,
  useRevokeSpecificSession,
  useUpdateUserPreferences,
  useUserPreferences,
} from '@/hooks/use-portal-queries';

type SettingsSectionKey = 'notifications' | 'appearance' | 'devices' | 'support' | 'danger';

const EXTERNAL_POLICY_LINKS = [
  { label: 'Privacy Policy', href: 'https://mangahealthcare.com/privacy-policy' },
  { label: 'Data Policy', href: 'https://mangahealthcare.com/data-policy' },
  { label: 'Terms of Service', href: 'https://mangahealthcare.com/terms-of-service' },
];

interface PartnerNotificationPrefsState {
  email_consultation_reminders: boolean;
  push_consultation_reminders: boolean;
  email_prescriptions_labs: boolean;
  push_prescriptions_labs: boolean;
  email_queue_alerts: boolean;
  push_queue_alerts: boolean;
  email_announcements: boolean;
  push_announcements: boolean;
}

const DEFAULT_PREFS: PartnerNotificationPrefsState = {
  email_consultation_reminders: true,
  push_consultation_reminders: true,
  email_prescriptions_labs: true,
  push_prescriptions_labs: true,
  email_queue_alerts: true,
  push_queue_alerts: true,
  email_announcements: true,
  push_announcements: true,
};

export default function PartnerSettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = usePortalPreferences();
  const [activeSection, setActiveSection] = useState<SettingsSectionKey>('notifications');
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  // Notifications
  const { data: remotePrefs, isLoading: prefsLoading } = useUserPreferences(true);
  const updatePrefsMutation = useUpdateUserPreferences();
  const [notifPrefs, setNotifPrefs] = useState<PartnerNotificationPrefsState>(DEFAULT_PREFS);

  // Devices & Sessions
  const { data: sessionsData, isLoading: sessionsLoading } = usePatientSessions(
    activeSection === 'devices',
  );
  const revokeOtherMutation = useRevokeOtherSessions();
  const revokeSpecificMutation = useRevokeSpecificSession();
  const [revokingDeviceId, setRevokingDeviceId] = useState<string | null>(null);

  // Support Tickets
  const {
    data: supportTickets = [],
    isLoading: ticketsLoading,
    refetch: refetchTickets,
  } = useMySupportTickets(activeSection === 'support');
  const [ticketCategory, setTicketCategory] = useState<
    'GENERAL' | 'BILLING' | 'CLINICAL' | 'TECHNICAL'
  >('CLINICAL');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [submittingTicket, setSubmittingTicket] = useState(false);

  // Account Deactivation & OTP Deletion
  const deactivateMutation = useDeactivateAccount();
  const requestDeleteOtpMutation = useRequestDeleteOtp();
  const confirmDeleteMutation = useConfirmDeleteAccount();

  const [deactivateConfirmOpen, setDeactivateConfirmOpen] = useState(false);
  const [deactivateAckChecked, setDeactivateAckChecked] = useState(false);
  const [deactivateReason, setDeactivateReason] = useState('');

  const [deleteStep, setDeleteStep] = useState<'IDLE' | 'OTP_SENT'>('IDLE');
  const [deleteAckChecked, setDeleteAckChecked] = useState(false);
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteOtp, setDeleteOtp] = useState('');
  const [deletePhrase, setDeletePhrase] = useState('');

  useEffect(() => {
    const s = getAuthSession();
    if (s?.user) setSessionUser(s.user);
  }, []);

  useEffect(() => {
    if (remotePrefs?.notification_preferences) {
      setNotifPrefs((prev) => ({ ...prev, ...remotePrefs.notification_preferences }));
    }
  }, [remotePrefs]);

  const handleSaveNotifPrefs = async () => {
    setFeedback(null);
    try {
      await updatePrefsMutation.mutateAsync({ notification_preferences: notifPrefs });
      setFeedback({ type: 'success', message: 'Notification preferences saved.' });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to save notification preferences.',
      });
    }
  };

  const handleRevokeOthers = async () => {
    setFeedback(null);
    try {
      const res: any = await revokeOtherMutation.mutateAsync();
      setFeedback({
        type: 'success',
        message: res?.message || 'All other device sessions signed out.',
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to revoke other sessions.',
      });
    }
  };

  const handleRevokeDevice = async (sessionId: string) => {
    setFeedback(null);
    setRevokingDeviceId(sessionId);
    try {
      const res: any = await revokeSpecificMutation.mutateAsync(sessionId);
      setFeedback({
        type: 'success',
        message: res?.message || 'Selected device signed out successfully.',
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to sign out selected device.',
      });
    } finally {
      setRevokingDeviceId(null);
    }
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketMessage.trim()) return;
    setFeedback(null);
    setSubmittingTicket(true);
    try {
      const res = await submitPortalSupportTicket({
        category: ticketCategory,
        subject: ticketSubject.trim(),
        message: ticketMessage.trim(),
      });
      if (!res.ok) {
        setFeedback({ type: 'error', message: res.message || 'Failed to submit support ticket.' });
      } else {
        setFeedback({
          type: 'success',
          message: res.message || 'Support request sent to Manga Operations.',
        });
        setTicketSubject('');
        setTicketMessage('');
        void refetchTickets();
      }
    } finally {
      setSubmittingTicket(false);
    }
  };

  const handleDeactivateAccount = async () => {
    if (!deactivateAckChecked) return;
    setFeedback(null);
    try {
      await deactivateMutation.mutateAsync({
        confirm: true,
        reason: deactivateReason.trim() || undefined,
      });
      await logoutAuthorizedSession();
      clearAuthSession();
      router.replace('/partner/auth?status=deactivated');
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to deactivate facility account.',
      });
    }
  };

  const handleRequestDeleteOtp = async () => {
    if (!deleteAckChecked) return;
    setFeedback(null);
    try {
      const res: any = await requestDeleteOtpMutation.mutateAsync();
      setDeleteStep('OTP_SENT');
      setFeedback({
        type: 'success',
        message:
          res?.message || '6-digit deletion verification OTP sent to your facility email.',
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Could not send deletion confirmation OTP.',
      });
    }
  };

  const handleConfirmPermanentDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await confirmDeleteMutation.mutateAsync({
        otp: deleteOtp.trim(),
        confirmation_phrase: deletePhrase.trim(),
        reason: deleteReason.trim() || undefined,
      });
      await logoutAuthorizedSession();
      clearAuthSession();
      router.replace('/partner/auth?status=deleted');
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'OTP verification failed or invalid confirmation phrase.',
      });
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] flex flex-row md:flex-col items-center justify-between gap-8">
        <div>
          {/* <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            Partner Network • Account Settings
          </span> */}
          <h1 className="font-serif text-3xl text-[#080331] font-normal mt-2">
            Account Settings
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            Manage notification channels, clinical theme, active partner devices, support inquiries, and account lifecycle controls.
          </p>
        </div>

        <Link
          href="/partner/profile"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#f8f3eb] border border-[#efeeeb] text-xs font-semibold text-[#080331] hover:bg-[#e1f4df]/50 transition"
        >
          <UserCheck className="w-4 h-4 text-[#0a3922]" />
          <span>Edit Facility Profile</span>
        </Link>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-[#e1f4df] border-[#b1dbb8] text-[#0f3e17]'
              : 'bg-[#ffede8] border-[#ff643b]/40 text-[#c93b18]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="font-medium">{feedback.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Mini Side Navigation */}
        <aside
          aria-label="Partner Account Settings Navigation"
          className="lg:col-span-4 xl:col-span-3 bg-white rounded-2xl p-3 border border-[#efeeeb] space-y-4 lg:sticky lg:top-20"
        >
          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {(
              [
                { key: 'notifications', label: 'Notifications Preference', icon: Bell },
                { key: 'appearance', label: 'Workspace Theme', icon: Sun },
                { key: 'devices', label: 'Device Management', icon: Laptop },
                { key: 'support', label: 'Support & Tickets', icon: LifeBuoy },
                { key: 'danger', label: 'Deactivate & Delete', icon: ShieldAlert },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.key;
              const isDanger = item.key === 'danger';
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveSection(item.key)}
                  className={`shrink-0 lg:w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-2.5 text-xs font-semibold transition border ${
                    active
                      ? isDanger
                        ? 'bg-[#ff643b] text-white border-[#ff643b]'
                        : 'bg-[#0a3922] text-white border-[#0a3922]'
                      : isDanger
                      ? 'text-[#c93b18] border-transparent hover:bg-[#ffede8]'
                      : 'text-[#080331] border-transparent hover:bg-[#f8f3eb]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-[#efeeeb] space-y-1">
            {EXTERNAL_POLICY_LINKS.map((doc) => (
              <a
                key={doc.href}
                href={doc.href}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-xs font-medium text-[#080331] hover:bg-[#f8f3eb] transition"
              >
                <span>{doc.label}</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#747679]" />
              </a>
            ))}
          </div>
        </aside>

        {/* Settings Content Panel */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-6">
          {/* 1. Notifications */}
          {activeSection === 'notifications' && (
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-6">
              <div>
                <h2 className="font-serif text-2xl text-[#080331]">Notifications Preference</h2>
                <p className="text-xs text-[#747679] mt-1">
                  Control how Manga Healthcare alerts your facility for order lookups, accreditation, and platform announcements.
                </p>
              </div>

              {prefsLoading ? (
                <p className="text-xs text-[#747679]">Loading notification settings...</p>
              ) : (
                <div className="space-y-4">
                  {[
                    {
                      title: 'Prescription & Diagnostic Orders',
                      subtitle: 'Verification alerts and e-prescription dispensing receipts',
                      emailKey: 'email_prescriptions_labs' as const,
                      pushKey: 'push_prescriptions_labs' as const,
                    },
                    {
                      title: 'Accreditation & Compliance Updates',
                      subtitle: 'Admin Ops vetting status and document clarification emails',
                      emailKey: 'email_queue_alerts' as const,
                      pushKey: 'push_queue_alerts' as const,
                    },
                    {
                      title: 'Platform Announcements',
                      subtitle: 'Service downtime notices and NDPR policy updates',
                      emailKey: 'email_announcements' as const,
                      pushKey: 'push_announcements' as const,
                    },
                  ].map((row) => (
                    <div
                      key={row.emailKey}
                      className="p-4 rounded-xl bg-[#f8f3eb]/45 border border-[#efeeeb] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <strong className="text-xs text-[#080331] block">{row.title}</strong>
                        <span className="text-[11px] text-[#747679]">{row.subtitle}</span>
                      </div>

                      <div className="flex items-center gap-4 text-xs">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={notifPrefs[row.emailKey]}
                            onChange={(e) =>
                              setNotifPrefs((p) => ({ ...p, [row.emailKey]: e.target.checked }))
                            }
                            className="accent-[#0a3922]"
                          />
                          <Mail className="w-3.5 h-3.5 text-[#747679]" />
                          <span>Email</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={notifPrefs[row.pushKey]}
                            onChange={(e) =>
                              setNotifPrefs((p) => ({ ...p, [row.pushKey]: e.target.checked }))
                            }
                            className="accent-[#0a3922]"
                          />
                          <Bell className="w-3.5 h-3.5 text-[#747679]" />
                          <span>Push</span>
                        </label>
                      </div>
                    </div>
                  ))}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={updatePrefsMutation.isPending}
                      onClick={handleSaveNotifPrefs}
                      className="px-6 py-2.5 rounded-full bg-[#ff643b] text-white text-xs font-semibold uppercase tracking-wider hover:brightness-110 disabled:opacity-50"
                    >
                      {updatePrefsMutation.isPending ? 'Saving...' : 'Save Preferences'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. Theme */}
          {activeSection === 'appearance' && (
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-4">
              <div>
                <h2 className="font-serif text-2xl text-[#080331]">Workspace Theme Mode</h2>
                <p className="text-xs text-[#747679] mt-1">
                  Switch between Warm Cream daylight readability and low-glare Dark Mode.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setTheme('LIGHT');
                    setFeedback({ type: 'success', message: 'Switched to Light Mode.' });
                  }}
                  className={`p-4 rounded-xl border text-left transition ${
                    theme === 'LIGHT'
                      ? 'border-[#0a3922] bg-[#e1f4df]/50'
                      : 'border-[#efeeeb] bg-[#f8f3eb]/40 hover:bg-[#f8f3eb]'
                  }`}
                >
                  <Sun className="w-4 h-4 text-[#ff643b] mb-2" />
                  <strong className="text-xs text-[#080331] block">Light (Warm Cream)</strong>
                  <span className="text-[11px] text-[#747679]">Standard counter readability</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTheme('DARK');
                    setFeedback({ type: 'success', message: 'Switched to Dark Mode.' });
                  }}
                  className={`p-4 rounded-xl border text-left transition ${
                    theme === 'DARK'
                      ? 'border-[#0a3922] bg-[#e1f4df]/50'
                      : 'border-[#efeeeb] bg-[#f8f3eb]/40 hover:bg-[#f8f3eb]'
                  }`}
                >
                  <Moon className="w-4 h-4 text-[#4865ff] mb-2" />
                  <strong className="text-xs text-[#080331] block">Dark Clinical</strong>
                  <span className="text-[11px] text-[#747679]">Reduced glare for late-night shifts</span>
                </button>
              </div>
            </div>
          )}

          {/* 3. Device Management */}
          {activeSection === 'devices' &&
            (() => {
              const deviceSessions: any[] =
                Array.isArray(sessionsData?.sessions) && sessionsData.sessions.length > 0
                  ? sessionsData.sessions
                  : sessionsData?.current_session
                  ? [sessionsData.current_session]
                  : [];
              const otherDevicesCount = deviceSessions.filter((d) => !d.is_current).length;

              return (
                <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-serif text-2xl text-[#080331]">Device Management</h2>
                      <p className="text-xs text-[#747679] mt-1">
                        Review all terminals currently signed in to your facility account. You can sign out any remote device below; your active counter device remains signed in while in use.
                      </p>
                    </div>

                    {otherDevicesCount > 0 && (
                      <button
                        type="button"
                        disabled={revokeOtherMutation.isPending}
                        onClick={handleRevokeOthers}
                        className="px-4 py-2 rounded-full bg-[#ffede8] border border-[#ff643b]/35 text-xs font-semibold text-[#c93b18] hover:bg-[#ff643b] hover:text-white transition disabled:opacity-50"
                      >
                        {revokeOtherMutation.isPending
                          ? 'Signing out others...'
                          : 'Sign Out All Other Devices'}
                      </button>
                    )}
                  </div>

                  {sessionsLoading ? (
                    <p className="text-xs text-[#747679]">Checking active device sessions...</p>
                  ) : (
                    <div className="space-y-3">
                      {deviceSessions.map((dev: any) => {
                        const isMobile = /android|ios|iphone|ipad|mobile/i.test(
                          `${dev.os || ''} ${dev.device_label || ''}`,
                        );
                        const DeviceIcon = isMobile ? Smartphone : Laptop;
                        return (
                          <div
                            key={dev.id || dev.device_label}
                            className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                              dev.is_current
                                ? 'bg-[#e1f4df]/45 border-[#b1dbb8]'
                                : 'bg-[#f8f3eb]/45 border-[#efeeeb]'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                                  dev.is_current
                                    ? 'bg-[#0a3922] text-white'
                                    : 'bg-white border border-neutral-200 text-[#080331]'
                                }`}
                              >
                                <DeviceIcon className="w-5 h-5" />
                              </div>
                              <div className="text-xs">
                                <strong className="text-[#080331] block">
                                  {dev.device_label || 'Web Browser Session'}
                                </strong>
                                <span
                                  className={dev.is_current ? 'text-[#0f3e17]' : 'text-[#747679]'}
                                >
                                  {dev.is_current
                                    ? `Signed in as ${sessionUser?.name || 'Partner'} (${sessionUser?.public_id || 'PRT'})`
                                    : `Last active ${
                                        dev.last_active_at
                                          ? new Date(dev.last_active_at).toLocaleString()
                                          : 'Recently'
                                      }`}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              {dev.is_current ? (
                                <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#e1f4df] text-[#0f3e17] border border-[#b1dbb8]">
                                  Current Active Device
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={revokingDeviceId === dev.id}
                                  onClick={() => handleRevokeDevice(dev.id)}
                                  className="px-3.5 py-1.5 rounded-full bg-white border border-[#ff643b]/40 text-xs font-semibold text-[#c93b18] inline-flex items-center gap-1.5 hover:bg-[#ffede8] disabled:opacity-50"
                                >
                                  <LogOut className="w-3.5 h-3.5" />
                                  <span>
                                    {revokingDeviceId === dev.id ? 'Signing out...' : 'Sign Out Device'}
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

          {/* 4. Support & Tickets */}
          {activeSection === 'support' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSubmitTicket}
                className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-4 text-xs"
              >
                <h2 className="font-serif text-2xl text-[#080331]">Submit Partner Support Request</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">Category</label>
                    <select
                      value={ticketCategory}
                      onChange={(e) => setTicketCategory(e.target.value as any)}
                      className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-white"
                    >
                      <option value="CLINICAL">Prescription / Lab Lookup</option>
                      <option value="BILLING">Facility Accreditation</option>
                      <option value="TECHNICAL">Technical Issue</option>
                      <option value="GENERAL">General Support</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">Subject</label>
                    <input
                      type="text"
                      required
                      value={ticketSubject}
                      onChange={(e) => setTicketSubject(e.target.value)}
                      placeholder="Brief summary of request"
                      className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">Message</label>
                  <textarea
                    rows={4}
                    required
                    value={ticketMessage}
                    onChange={(e) => setTicketMessage(e.target.value)}
                    placeholder="Provide details so Manga Operations can resolve your request..."
                    className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingTicket}
                    className="px-6 py-2.5 rounded-full bg-[#ff643b] text-white font-semibold inline-flex items-center gap-1.5 hover:brightness-110 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submittingTicket ? 'Submitting...' : 'Send Ticket'}</span>
                  </button>
                </div>
              </form>

              <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-3">
                <h3 className="font-serif text-xl text-[#080331]">Submitted Tickets</h3>
                {ticketsLoading ? (
                  <p className="text-xs text-[#747679]">Loading tickets...</p>
                ) : supportTickets.length === 0 ? (
                  <p className="text-xs text-[#747679]">No support requests sent yet.</p>
                ) : (
                  <div className="space-y-3">
                    {supportTickets.map((t: any) => (
                      <div
                        key={t.id}
                        className="p-4 rounded-xl bg-[#f8f3eb]/45 border border-[#efeeeb] text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-[#080331]">{t.subject}</strong>
                          <span className="px-2 py-0.5 rounded-full bg-white border border-neutral-200 text-[10px] font-semibold">
                            {t.status}
                          </span>
                        </div>
                        <p className="text-[#5a5c63]">{t.message}</p>
                        {t.admin_reply && (
                          <div className="mt-2 p-2.5 rounded-lg bg-[#e1f4df]/70 text-[#0f3e17]">
                            <strong>Admin Response:</strong> {t.admin_reply}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5. Deactivate & Delete */}
          {activeSection === 'danger' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-[#ff643b] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="font-serif text-xl text-[#080331]">
                      Temporarily Deactivate Facility Account
                    </h2>
                    <p className="text-xs text-[#747679] mt-1">
                      Suspends counter lookups and login access until reactivated via Admin Operations.
                    </p>
                  </div>
                </div>

                {!deactivateConfirmOpen ? (
                  <button
                    type="button"
                    onClick={() => setDeactivateConfirmOpen(true)}
                    className="px-5 py-2 rounded-full border border-[#ff643b]/40 text-xs font-semibold text-[#c93b18] hover:bg-[#ffede8]"
                  >
                    Request Temporary Deactivation
                  </button>
                ) : (
                  <div className="p-4 rounded-xl bg-[#ffede8]/60 border border-[#ff643b]/30 space-y-3 text-xs">
                    <textarea
                      rows={2}
                      value={deactivateReason}
                      onChange={(e) => setDeactivateReason(e.target.value)}
                      placeholder="Reason for deactivating facility account (optional)"
                      className="w-full border border-neutral-200 rounded-xl px-3 py-2 bg-white"
                    />
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={deactivateAckChecked}
                        onChange={(e) => setDeactivateAckChecked(e.target.checked)}
                        className="mt-0.5 accent-[#c93b18]"
                      />
                      <span>
                        I confirm that this partner facility will immediately lose patient ID lookup access until restored.
                      </span>
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={!deactivateAckChecked || deactivateMutation.isPending}
                        onClick={handleDeactivateAccount}
                        className="px-5 py-2 rounded-full bg-[#c93b18] text-white font-semibold disabled:opacity-45"
                      >
                        {deactivateMutation.isPending ? 'Deactivating...' : 'Confirm Deactivation'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeactivateConfirmOpen(false)}
                        className="px-4 py-2 rounded-full border border-neutral-200 bg-white font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#ff643b]/30 space-y-4">
                <div className="flex items-start gap-3">
                  <Trash2 className="w-5 h-5 text-[#c93b18] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="font-serif text-xl text-[#080331]">
                      Permanently Delete Facility Account (OTP Required)
                    </h2>
                    <p className="text-xs text-[#747679] mt-1">
                      Irreversibly removes partner login credentials while preserving statutory NDPR audit history.
                    </p>
                  </div>
                </div>

                {deleteStep === 'IDLE' ? (
                  <div className="space-y-3 text-xs">
                    <input
                      type="text"
                      value={deleteReason}
                      onChange={(e) => setDeleteReason(e.target.value)}
                      placeholder="Reason for permanent deletion (optional)"
                      className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                    />
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={deleteAckChecked}
                        onChange={(e) => setDeleteAckChecked(e.target.checked)}
                        className="mt-0.5 accent-[#c93b18]"
                      />
                      <span>
                        I understand permanent deletion cannot be undone and requires email OTP verification.
                      </span>
                    </label>
                    <button
                      type="button"
                      disabled={!deleteAckChecked || requestDeleteOtpMutation.isPending}
                      onClick={handleRequestDeleteOtp}
                      className="px-5 py-2.5 rounded-full bg-[#c93b18] text-white font-semibold disabled:opacity-45"
                    >
                      {requestDeleteOtpMutation.isPending
                        ? 'Sending OTP...'
                        : 'Send Deletion Verification OTP'}
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleConfirmPermanentDelete} className="space-y-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-[#080331] mb-1">
                          6-Digit Email OTP
                        </label>
                        <input
                          type="text"
                          required
                          value={deleteOtp}
                          onChange={(e) => setDeleteOtp(e.target.value)}
                          placeholder="Enter OTP"
                          className="w-full font-mono border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#080331] mb-1">
                          Type <code className="font-mono font-bold">DELETE</code> to confirm
                        </label>
                        <input
                          type="text"
                          required
                          value={deletePhrase}
                          onChange={(e) => setDeletePhrase(e.target.value)}
                          placeholder="DELETE"
                          className="w-full font-mono border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-[#f8f3eb]/20"
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={confirmDeleteMutation.isPending}
                        className="px-5 py-2.5 rounded-full bg-[#c93b18] text-white font-semibold disabled:opacity-50"
                      >
                        {confirmDeleteMutation.isPending
                          ? 'Deleting...'
                          : 'Verify OTP & Delete Account'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteStep('IDLE')}
                        className="px-4 py-2 rounded-full border border-neutral-200 font-semibold"
                      >
                        Back
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
