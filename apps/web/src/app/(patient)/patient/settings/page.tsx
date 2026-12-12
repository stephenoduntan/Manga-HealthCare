'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bell,
  CheckCircle2,
  ExternalLink,
  Laptop,
  LifeBuoy,
  LogOut,
  Mail,
  MapPin,
  Moon,
  PhoneCall,
  Send,
  ShieldAlert,
  Smartphone,
  Sun,
  Trash2,
  UserCheck,
  AlertTriangle,
} from 'lucide-react';
import { NIGERIA_LOCATIONS } from '@manga/design-system';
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
  useServiceLocations,
  useUpdateUserPreferences,
  useUserPreferences,
} from '@/hooks/use-portal-queries';

type SettingsSectionKey = 'appearance' | 'notifications' | 'devices' | 'support' | 'danger';

const EXTERNAL_POLICY_LINKS = [
  {
    label: 'Privacy Policy',
    href: 'https://mangahealthcare.com/privacy-policy',
  },
  {
    label: 'Data Policy',
    href: 'https://mangahealthcare.com/data-policy',
  },
  {
    label: 'Terms of Service',
    href: 'https://mangahealthcare.com/terms-of-service',
  },
];

interface NotificationPrefsState {
  email_consultation_reminders: boolean;
  push_consultation_reminders: boolean;
  email_prescriptions_labs: boolean;
  push_prescriptions_labs: boolean;
  email_queue_alerts: boolean;
  push_queue_alerts: boolean;
  email_announcements: boolean;
  push_announcements: boolean;
}

const DEFAULT_PREFS: NotificationPrefsState = {
  email_consultation_reminders: true,
  push_consultation_reminders: true,
  email_prescriptions_labs: true,
  push_prescriptions_labs: true,
  email_queue_alerts: true,
  push_queue_alerts: true,
  email_announcements: true,
  push_announcements: false,
};

export default function PatientSettingsPage() {
  const router = useRouter();
  const { theme, setTheme, location, updateLocation } = usePortalPreferences();
  const [activeSection, setActiveSection] = useState<SettingsSectionKey>('notifications');
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  // Location & Admin settings feed
  const { data: locData } = useServiceLocations(true);
  const [selectedState, setSelectedState] = useState(location.state || 'Lagos');
  const [selectedCity, setSelectedCity] = useState(location.city || 'Lagos');

  // Notifications
  const { data: remotePrefs, isLoading: prefsLoading } = useUserPreferences(true);
  const updatePrefsMutation = useUpdateUserPreferences();
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefsState>(DEFAULT_PREFS);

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
  const [ticketCategory, setTicketCategory] = useState<'GENERAL' | 'BILLING' | 'CLINICAL' | 'TECHNICAL'>('GENERAL');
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
  const [deletePhrase, setDeletePhrase] = useState('');
  const [deleteOtp, setDeleteOtp] = useState('');
  const [deleteOtpInfo, setDeleteOtpInfo] = useState<{
    maskedEmail?: string;
    message?: string;
    sandboxOtp?: string;
  } | null>(null);

  useEffect(() => {
    setSessionUser(getAuthSession()?.user || null);
  }, []);

  useEffect(() => {
    setSelectedState(location.state || 'Lagos');
    setSelectedCity(location.city || 'Lagos');
  }, [location]);

  useEffect(() => {
    if (remotePrefs?.notification_preferences) {
      setNotifPrefs({ ...DEFAULT_PREFS, ...remotePrefs.notification_preferences });
    }
  }, [remotePrefs]);

  const availableLocations = useMemo(() => {
    const adminLocs = Array.isArray(locData?.locations) ? locData.locations : [];
    if (adminLocs.length > 0) {
      return adminLocs.map((l) => ({
        state: l.state,
        cities: l.cities && l.cities.length > 0 ? l.cities : [l.state],
        emergencyNumber:
          l.effective_emergency_number || locData?.general_emergency?.emergency_number || '112',
        ambulanceNumber:
          l.effective_ambulance_number || locData?.general_emergency?.ambulance_number || '767',
      }));
    }
    return NIGERIA_LOCATIONS.map((l) => ({
      state: l.state,
      cities: [...l.cities],
      emergencyNumber: '112',
      ambulanceNumber: '767',
    }));
  }, [locData]);

  const activeStateObj = useMemo(() => {
    return (
      availableLocations.find(
        (loc) => loc.state.toLowerCase() === (selectedState || '').toLowerCase(),
      ) || availableLocations[0]
    );
  }, [availableLocations, selectedState]);

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    await updateLocation({ state: selectedState, city: selectedCity });
    setFeedback({
      type: 'success',
      message: `Location routing updated to ${selectedCity}, ${selectedState}.`,
    });
  };

  const handleSaveNotifications = async () => {
    setFeedback(null);
    try {
      await updatePrefsMutation.mutateAsync({ notification_preferences: notifPrefs });
      setFeedback({
        type: 'success',
        message: 'Email and Push notification preferences saved.',
      });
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
        message: res?.message || 'Signed out from all other device sessions.',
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
          message: res.message || 'Support request sent to Manga Healthcare Support Team.',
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
      router.replace('/patient/auth?status=deactivated');
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Could not deactivate account right now.',
      });
    }
  };

  const handleRequestDeleteOtp = async () => {
    if (!deleteAckChecked) return;
    setFeedback(null);
    try {
      const res: any = await requestDeleteOtpMutation.mutateAsync();
      setDeleteOtpInfo({
        maskedEmail: res?.masked_email,
        message: res?.message,
        sandboxOtp: res?.sandbox_otp,
      });
      setDeleteStep('OTP_SENT');
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to dispatch account deletion verification OTP.',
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
      router.replace('/patient/auth?status=deleted');
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'OTP verification failed or invalid confirmation phrase.',
      });
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-8">
        <div>
          {/* <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            Patient Portal • Account Settings
          </span> */}
          <h1 className="font-serif text-3xl text-[#080331] font-normal mt-2">
            Account Settings &amp; Preferences
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            Manage notifications, active device sessions, regional routing, support inquiries, and
            account lifecycle controls.
          </p>
        </div>

        <Link
          href="/patient/profile"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#f8f3eb] border border-[#efeeeb] text-xs font-semibold text-[#080331] hover:bg-[#e1f4df]/50 transition"
        >
          <UserCheck className="w-4 h-4 text-[#0a3922]" />
          <span>Edit Health Profile</span>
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
          aria-label="Account Settings Navigation"
          className="lg:col-span-4 xl:col-span-3 bg-white rounded-lg p-3 border border-[#efeeeb] shadow-xs space-y-4 lg:sticky lg:top-20"
        >
          <div className="space-y-1">
            {/* <span className="text-[10px] font-semibold uppercase tracking-wider text-[#747679] px-3 py-1 block">
              Settings Sections
            </span> */}
            <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
              {(
                [
                  {
                    key: 'notifications',
                    label: 'Notifications Preference',
                    icon: Bell,
                  },
                  {
                    key: 'appearance',
                    label: 'Theme & Location',
                    icon: Sun,
                  },
                  {
                    key: 'devices',
                    label: 'Device Management',
                    icon: Laptop,
                  },
                  {
                    key: 'support',
                    label: 'Support & Tickets',
                    icon: LifeBuoy,
                  },
                  {
                    key: 'danger',
                    label: 'Deactivate & Delete',
                    icon: ShieldAlert,
                  },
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
          </div>

          <div className="pt-3 border-t border-[#efeeeb] space-y-1">
            {/* <span className="text-[10px] font-semibold uppercase tracking-wider text-[#747679] px-3 py-1 block">
              Legal &amp; Policies (Website)
            </span> */}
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

        {/* Active Settings Content Panel */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-6">
          {/* 1. Theme & Location */}
          {activeSection === 'appearance' && (
            <div className="space-y-6">
              <div className="bg-white rounded-lg p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-4">
                <div className="flex items-center gap-2">
                  {/* {theme === 'DARK' ? (
                    <Moon className="w-5 h-5 text-[#4865ff]" />
                  ) : (
                    <Sun className="w-5 h-5 text-[#ff643b]" />
                  )} */}
                  <h2 className="font-serif text-xl text-[#080331]">Clinical Theme Mode</h2>
                </div>
                <p className="text-xs text-[#747679]">
                  Switch between Warm Cream daylight mode and low-glare Dark Clinical mode.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setTheme('LIGHT');
                      setFeedback({ type: 'success', message: 'Switched to Light Clinical Mode.' });
                    }}
                    className={`p-4 rounded-lg border text-left transition ${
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
                      setFeedback({ type: 'success', message: 'Switched to Dark Clinical Mode.' });
                    }}
                    className={`p-4 rounded-lg border text-left transition ${
                      theme === 'DARK'
                        ? 'border-[#4865ff] bg-[#ebf0f8]'
                        : 'border-[#efeeeb] bg-[#f8f3eb]/40 hover:bg-[#f8f3eb]'
                    }`}
                  >
                    <Moon className="w-4 h-4 text-[#4865ff] mb-2" />
                    <strong className="text-xs text-[#080331] block">Dark Clinical</strong>
                    <span className="text-[11px] text-[#747679]">Reduced evening glare</span>
                  </button>
                </div>
              </div>

              <form
                onSubmit={handleSaveLocation}
                className="bg-white rounded-lg p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-4"
              >
                <div className="flex items-center gap-2">
                  {/* <MapPin className="w-5 h-5 text-[#0a3922]" /> */}
                  <h2 className="font-serif text-xl text-[#080331]">
                    Service Location &amp; Emergency Routing
                  </h2>
                </div>
                <p className="text-xs text-[#747679]">
                  Locations and emergency dispatch numbers below are centrally configured by Manga
                  Operations.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#747679] mb-1">
                      State / FCT
                    </label>
                    <select
                      value={selectedState}
                      onChange={(e) => {
                        const next = e.target.value;
                        setSelectedState(next);
                        const found = availableLocations.find((s) => s.state === next);
                        if (found && found.cities.length > 0) {
                          setSelectedCity(found.cities[0] ?? next);
                        }
                      }}
                      className="w-full text-xs border border-[#efeeeb] rounded-xl px-3 py-2.5 bg-white"
                    >
                      {availableLocations.map((loc) => (
                        <option key={loc.state} value={loc.state}>
                          {loc.state}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#747679] mb-1">
                      City / Area
                    </label>
                    <select
                      value={selectedCity}
                      onChange={(e) => setSelectedCity(e.target.value)}
                      className="w-full text-xs border border-[#efeeeb] rounded-xl px-3 py-2.5 bg-white"
                    >
                      {(activeStateObj?.cities || [selectedState]).map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {activeStateObj && (
                  <div className="p-3.5 rounded-xl bg-[#ffede8]/60 border border-[#ff643b]/25 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-[#080331]">
                      <PhoneCall className="w-4 h-4 text-[#ff643b]" />
                      <span>
                        Emergency ({activeStateObj.state}):{' '}
                        <strong className="font-mono">{activeStateObj.emergencyNumber}</strong> •
                        Ambulance:{' '}
                        <strong className="font-mono">{activeStateObj.ambulanceNumber}</strong>
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-full bg-[#0a3922] text-white text-xs font-semibold hover:bg-[#0f3e17] transition"
                  >
                    Save Location Preference
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 2. Notifications Preference (Email / Push) */}
          {activeSection === 'notifications' && (
            <div className="bg-white rounded-lg p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-6">
              <div>
                <h2 className="font-serif text-2xl text-[#080331]">Notifications Preference</h2>
                <p className="text-xs text-[#747679] mt-1">
                  Control how you receive Email and Push alerts across consultations, e-prescriptions,
                  live queue movement, and platform notices.
                </p>
              </div>

              {prefsLoading ? (
                <p className="text-xs text-[#747679]">Loading notification settings...</p>
              ) : (
                <div className="space-y-3">
                  {[
                    {
                      title: 'Consultation Booking & Follow-up Reminders',
                      desc: 'Appointment confirmations, calendar reminders, and 7-day follow-up window notices.',
                      emailKey: 'email_consultation_reminders' as const,
                      pushKey: 'push_consultation_reminders' as const,
                    },
                    {
                      title: 'Prescriptions & Lab Referral Updates',
                      desc: 'Alerts when a doctor issues signed e-prescriptions, lab requests, or partner pickup codes.',
                      emailKey: 'email_prescriptions_labs' as const,
                      pushKey: 'push_prescriptions_labs' as const,
                    },
                    {
                      title: 'Live Lobby Queue & Doctor Ready Alerts',
                      desc: 'Urgent notifications when a verified clinician claims your consultation from the queue.',
                      emailKey: 'email_queue_alerts' as const,
                      pushKey: 'push_queue_alerts' as const,
                    },
                    {
                      title: 'Platform Announcements & Health Advisories',
                      desc: 'Service notices, maintenance windows, and regional care broadcasts from Manga Ops.',
                      emailKey: 'email_announcements' as const,
                      pushKey: 'push_announcements' as const,
                    },
                  ].map((row) => (
                    <div
                      key={row.emailKey}
                      className="p-4 rounded-xl bg-[#f8f3eb]/50 border border-[#efeeeb] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-0.5 max-w-md">
                        <strong className="text-xs text-[#080331] block">{row.title}</strong>
                        <span className="text-[11px] text-[#747679]">{row.desc}</span>
                      </div>

                      <div className="flex items-center gap-4 shrink-0 text-xs">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={notifPrefs[row.emailKey]}
                            onChange={(e) =>
                              setNotifPrefs((prev) => ({
                                ...prev,
                                [row.emailKey]: e.target.checked,
                              }))
                            }
                            className="accent-[#0a3922]"
                          />
                          {/* <Mail className="w-3.5 h-3.5 text-[#747679]" /> */}
                          <span className="font-medium text-[#080331]">Email</span>
                        </label>

                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={notifPrefs[row.pushKey]}
                            onChange={(e) =>
                              setNotifPrefs((prev) => ({
                                ...prev,
                                [row.pushKey]: e.target.checked,
                              }))
                            }
                            className="accent-[#0a3922]"
                          />
                          {/* <Smartphone className="w-3.5 h-3.5 text-[#747679]" /> */}
                          <span className="font-medium text-[#080331]">Push</span>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end pt-2 border-t border-[#efeeeb]">
                <button
                  type="button"
                  disabled={updatePrefsMutation.isPending}
                  onClick={handleSaveNotifications}
                  className="px-6 py-2.5 rounded-full bg-[#ff643b] text-white text-xs font-semibold hover:bg-brightness-110 transition disabled:opacity-50"
                >
                  {updatePrefsMutation.isPending ? 'Saving...' : 'Save Notification Preferences'}
                </button>
              </div>
            </div>
          )}

          {/* 3. Device Management */}
          {activeSection === 'devices' && (() => {
            const deviceSessions: any[] = Array.isArray(sessionsData?.sessions) && sessionsData.sessions.length > 0
              ? sessionsData.sessions
              : sessionsData?.current_session
              ? [sessionsData.current_session]
              : [];
            const otherDevicesCount = deviceSessions.filter((d) => !d.is_current).length;

            return (
              <div className="bg-white rounded-lg p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-2xl text-[#080331]">Device Management</h2>
                    <p className="text-xs text-[#747679] mt-1">
                      Review all devices currently signed in to your account and sign out any other recognized or unrecognized device. Your active device cannot be signed out from here while in use.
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
                      const isMobile =
                        /android|ios|iphone|ipad|mobile/i.test(`${dev.os || ''} ${dev.device_label || ''}`);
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
                              <span className={dev.is_current ? 'text-[#0f3e17]' : 'text-[#747679]'}>
                                {dev.is_current
                                  ? `Signed in as ${sessionUser?.name || 'Patient'} (${sessionUser?.public_id || 'PAT'})`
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
                className="bg-white rounded-lg p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-4"
              >
                <div className="flex items-center gap-2">
                  {/* <LifeBuoy className="w-5 h-5 text-[#0a3922]" /> */}
                  <h2 className="font-serif text-2xl text-[#080331]">
                    Contact Manga Healthcare Support
                  </h2>
                </div>
                <p className="text-xs text-[#747679]">
                  Tickets are routed directly to the Admin Support Desk and replies are delivered to
                  your registered email as well as shown below.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-[#080331] mb-1">Category</label>
                    <select
                      value={ticketCategory}
                      onChange={(e) => setTicketCategory(e.target.value as any)}
                      className="w-full border border-[#efeeeb] rounded-xl px-3 py-2.5 bg-white"
                    >
                      <option value="GENERAL">General Inquiry</option>
                      <option value="CLINICAL">Consultation / Clinical</option>
                      <option value="BILLING">Billing &amp; Payment</option>
                      <option value="TECHNICAL">Technical Issue</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-[#080331] mb-1">Subject</label>
                    <input
                      type="text"
                      required
                      value={ticketSubject}
                      onChange={(e) => setTicketSubject(e.target.value)}
                      placeholder="Brief summary of how we can help..."
                      className="w-full border border-[#efeeeb] rounded-xl px-3 py-2.5 bg-[#f8f3eb]/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#080331] mb-1">Message</label>
                  <textarea
                    rows={3}
                    required
                    value={ticketMessage}
                    onChange={(e) => setTicketMessage(e.target.value)}
                    placeholder="Provide details (booking reference, prescription ID, or issue description)..."
                    className="w-full text-xs border border-[#efeeeb] rounded-xl p-3 bg-[#f8f3eb]/20"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingTicket}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#ff643b] text-white text-xs font-semibold hover:bg-brightness-110 transition disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submittingTicket ? 'Submitting...' : 'Submit Support Request'}</span>
                  </button>
                </div>
              </form>

              <div className="bg-white rounded-lg p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-4">
                <h3 className="font-serif text-xl text-[#080331]">Your Support Requests</h3>
                {ticketsLoading ? (
                  <p className="text-xs text-[#747679]">Loading tickets...</p>
                ) : supportTickets.length === 0 ? (
                  <p className="text-xs text-[#747679]">
                    No support tickets submitted yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {supportTickets.map((t: any) => (
                      <div
                        key={t.id}
                        className="p-4 rounded-xl bg-[#f8f3eb]/50 border border-[#efeeeb] space-y-2 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <strong className="text-[#080331]">{t.subject}</strong>
                          <span
                            className={`text-[10px] font-semibold uppercase px-2.5 py-0.5 rounded-full ${
                              t.status === 'RESOLVED' || t.status === 'REPLIED'
                                ? 'bg-[#e1f4df] text-[#0f3e17]'
                                : 'bg-[#ebf0f8] text-[#4865ff]'
                            }`}
                          >
                            {t.status} • {t.category}
                          </span>
                        </div>
                        <p className="text-[#222326]">{t.message}</p>
                        {t.admin_reply && (
                          <div className="p-3 rounded-lg bg-[#e1f4df]/70 border border-[#b1dbb8] text-[#0f3e17]">
                            <strong className="block text-[10px] uppercase tracking-wider mb-1">
                              Manga Support Response
                            </strong>
                            {t.admin_reply}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5. Account Deactivation & OTP-Verified Deletion */}
          {activeSection === 'danger' && (
            <div className="space-y-6">
              {/* Deactivate Track */}
              <div className="bg-white rounded-lg p-6 sm:p-8 border border-[#efeeeb] shadow-xs space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-xl text-[#080331]">
                      Temporarily Deactivate Account
                    </h2>
                    <p className="text-xs text-[#747679] mt-1">
                      Pauses portal sign-in and consultation bookings while preserving your encrypted
                      medical records under NDPR retention rules.
                    </p>
                  </div>
                  {!deactivateConfirmOpen && (
                    <button
                      type="button"
                      onClick={() => setDeactivateConfirmOpen(true)}
                      className="px-4 py-2 rounded-full border border-[#ff643b]/40 text-xs font-semibold text-[#c93b18] hover:bg-[#ffede8] shrink-0"
                    >
                      Deactivate Account
                    </button>
                  )}
                </div>

                {deactivateConfirmOpen && (
                  <div className="p-4 rounded-xl bg-[#f8f3eb] border border-[#ff643b]/30 space-y-3 text-xs">
                    <div className="flex items-center gap-2 font-semibold text-[#c93b18]">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Confirm Account Deactivation</span>
                    </div>
                    <input
                      type="text"
                      value={deactivateReason}
                      onChange={(e) => setDeactivateReason(e.target.value)}
                      placeholder="Optional reason for deactivating your account..."
                      className="w-full border border-[#efeeeb] rounded-xl px-3 py-2 bg-white"
                    />
                    <label className="flex items-start gap-2 cursor-pointer text-[#080331]">
                      <input
                        type="checkbox"
                        checked={deactivateAckChecked}
                        onChange={(e) => setDeactivateAckChecked(e.target.checked)}
                        className="mt-0.5 accent-[#ff643b]"
                      />
                      <span>
                        I confirm that my Patient Portal login will be paused immediately until
                        reactivated through Manga Healthcare Support.
                      </span>
                    </label>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={!deactivateAckChecked || deactivateMutation.isPending}
                        onClick={handleDeactivateAccount}
                        className="px-5 py-2 rounded-full bg-[#ff643b] text-white font-semibold disabled:opacity-45"
                      >
                        {deactivateMutation.isPending
                          ? 'Deactivating...'
                          : 'Yes, Deactivate My Account'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeactivateConfirmOpen(false);
                          setDeactivateAckChecked(false);
                        }}
                        className="px-4 py-2 rounded-full bg-white border border-neutral-200 font-semibold text-[#080331]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Permanent Deletion Track (OTP Required) */}
              <div className="bg-[#ffede8]/55 rounded-lg p-6 sm:p-8 border-2 border-[#ff643b]/40 shadow-xs space-y-4">
                <div className="flex items-start gap-3">
                  <Trash2 className="w-5 h-5 text-[#ff3b3b] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="font-serif text-xl text-[#080331]">
                      Permanently Delete Account
                    </h2>
                    <p className="text-xs text-[#222326] mt-1 leading-relaxed">
                      Permanent deletion removes your personal contact identity (name, email, phone)
                      and permanently closes your account. For security, an Email OTP verification
                      code and written confirmation phrase are mandatory.
                    </p>
                  </div>
                </div>

                {deleteStep === 'IDLE' ? (
                  <div className="space-y-3 bg-white/90 p-4 rounded-xl border border-[#ff643b]/25 text-xs">
                    <input
                      type="text"
                      value={deleteReason}
                      onChange={(e) => setDeleteReason(e.target.value)}
                      placeholder="Optional feedback on why you are leaving..."
                      className="w-full border border-[#efeeeb] rounded-xl px-3 py-2"
                    />
                    <label className="flex items-start gap-2 cursor-pointer text-[#080331]">
                      <input
                        type="checkbox"
                        checked={deleteAckChecked}
                        onChange={(e) => setDeleteAckChecked(e.target.checked)}
                        className="mt-0.5 accent-[#ff643b]"
                      />
                      <span>
                        I understand permanent deletion is irreversible and will immediately log me
                        out and anonymize my account profile.
                      </span>
                    </label>
                    <button
                      type="button"
                      disabled={!deleteAckChecked || requestDeleteOtpMutation.isPending}
                      onClick={handleRequestDeleteOtp}
                      className="px-5 py-2.5 rounded-full bg-[#ff3b3b] text-white font-semibold hover:brightness-110 transition disabled:opacity-45"
                    >
                      {requestDeleteOtpMutation.isPending
                        ? 'Sending OTP...'
                        : 'Delete Account'}
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleConfirmPermanentDelete}
                    className="space-y-4 bg-white p-5 rounded-xl border border-[#ff643b]/35 text-xs"
                  >
                    <div className="p-3 rounded-lg bg-[#ffede8] border border-[#ff643b]/30 text-[#c93b18]">
                      <strong>Verification Required:</strong>{' '}
                      {deleteOtpInfo?.message ||
                        `Enter the 6-digit OTP sent to ${deleteOtpInfo?.maskedEmail || 'your email'}.`}
                      {deleteOtpInfo?.sandboxOtp && (
                        <span className="block mt-1 font-mono font-bold">
                          Dev Sandbox OTP: {deleteOtpInfo.sandboxOtp}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-[#080331] mb-1">
                          Type &ldquo;DELETE MY ACCOUNT&rdquo;
                        </label>
                        <input
                          type="text"
                          required
                          value={deletePhrase}
                          onChange={(e) => setDeletePhrase(e.target.value)}
                          placeholder="DELETE MY ACCOUNT"
                          className="w-full border border-[#efeeeb] rounded-xl px-3 py-2.5 font-mono"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[#080331] mb-1">
                          6-Digit Security OTP
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          required
                          value={deleteOtp}
                          onChange={(e) => setDeleteOtp(e.target.value.replace(/\D/g, ''))}
                          placeholder="000000"
                          className="w-full border border-[#efeeeb] rounded-xl px-3 py-2.5 font-mono tracking-widest"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="submit"
                        disabled={
                          confirmDeleteMutation.isPending ||
                          deleteOtp.trim().length < 6 ||
                          deletePhrase.trim().toUpperCase() !== 'DELETE MY ACCOUNT'
                        }
                        className="px-6 py-2.5 rounded-full bg-[#c93b18] text-white font-semibold hover:bg-[#a92f10] transition disabled:opacity-45"
                      >
                        {confirmDeleteMutation.isPending
                          ? 'Verifying OTP & Deleting...'
                          : 'Finalize Permanent Account Deletion'}
                      </button>
                      <button
                        type="button"
                        onClick={handleRequestDeleteOtp}
                        disabled={requestDeleteOtpMutation.isPending}
                        className="px-4 py-2 rounded-full bg-[#f8f3eb] text-[#080331] font-semibold"
                      >
                        Resend OTP
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteStep('IDLE');
                          setDeleteOtp('');
                          setDeletePhrase('');
                        }}
                        className="px-4 py-2 rounded-full bg-white border border-neutral-200 text-[#080331] font-semibold"
                      >
                        Cancel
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
