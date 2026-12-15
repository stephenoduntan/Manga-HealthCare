'use client';

import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedApiFetch, getAuthSession } from '@manga/portal-core/lib/api-client';
import { normalizePortalRoutePath } from '@manga/portal-core/lib/domains';

export function getOrCreateClientDeviceId(): string {
  if (typeof window === 'undefined') return 'server-ssr';
  try {
    const key = 'manga_device_id_v1';
    let existing = window.localStorage.getItem(key);
    if (!existing) {
      existing =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return 'browser-session';
  }
}

export function usePatientDashboard(enabled = true) {
  return useQuery({
    queryKey: ['patient', 'dashboard'],
    enabled,
    queryFn: async () => {
      const res = await authorizedApiFetch('/api/v1/patients/me/dashboard');
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load patient dashboard');
      return res.data;
    },
  });
}

export function usePatientProfile(enabled = true) {
  return useQuery({
    queryKey: ['patient', 'profile'],
    enabled,
    queryFn: async () => {
      const res = await authorizedApiFetch('/api/v1/patients/me/profile');
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load patient profile');
      return res.data;
    },
  });
}

export function useUpdatePatientProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const res = await authorizedApiFetch('/api/v1/patients/me/profile', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to save medical bio-data profile');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['patient', 'profile'] });
      void qc.invalidateQueries({ queryKey: ['patient', 'dashboard'] });
    },
  });
}

export function usePatientRecords(page = 1, limit = 20, enabled = true) {
  return useQuery({
    queryKey: ['patient', 'records', page, limit],
    enabled,
    queryFn: async () => {
      const res = await authorizedApiFetch(`/api/v1/patients/me/history?page=${page}&limit=${limit}`);
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load patient history');
      return res.data;
    },
  });
}

export function useVerifiedDoctors(specialty?: string, enabled = true) {
  return useQuery({
    queryKey: ['bookings', 'doctors', specialty || 'ALL'],
    enabled,
    queryFn: async () => {
      const qs = specialty ? `?specialty=${encodeURIComponent(specialty)}` : '';
      const res = await authorizedApiFetch(`/api/v1/bookings/doctors${qs}`);
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load verified doctors');
      return Array.isArray(res.data) ? res.data : [];
    },
  });
}

export function useQueueStatus(enabled = true) {
  return useQuery({
    queryKey: ['bookings', 'queue-status'],
    enabled,
    staleTime: 5_000,
    refetchInterval: 10_000,
    queryFn: async () => {
      const res = await authorizedApiFetch('/api/v1/bookings/queue/status');
      if (!res.ok) return { queue_length: 0, estimated_wait_minutes: 0, is_surge: false, items: [] };
      return res.data;
    },
  });
}

export function useDoctorProfile(enabled = true) {
  return useQuery({
    queryKey: ['doctor', 'profile'],
    enabled,
    queryFn: async () => {
      const res = await authorizedApiFetch('/api/v1/doctors/me/profile');
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load doctor profile');
      return res.data;
    },
  });
}

export function useUpdateDoctorProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const res = await authorizedApiFetch('/api/v1/doctors/me/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to update clinician profile');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['doctor', 'profile'] });
    },
  });
}

export function useToggleDoctorLiveStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { is_online?: boolean; consultations_paused?: boolean }) => {
      const res = await authorizedApiFetch('/api/v1/doctors/availability/live-status', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to update consultation pause status');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['doctor', 'profile'] });
      void qc.invalidateQueries({ queryKey: ['doctor', 'queue'] });
    },
  });
}

export function useDoctorQueue(enabled = true) {
  return useQuery({
    queryKey: ['doctor', 'queue'],
    enabled,
    staleTime: 5_000,
    refetchInterval: 10_000,
    queryFn: async () => {
      const res = await authorizedApiFetch('/api/v1/doctors/queue');
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load doctor queue');
      return res.data;
    },
  });
}

export function useUserBookings(enabled = true) {
  return useQuery({
    queryKey: ['bookings', 'mine'],
    enabled,
    queryFn: async () => {
      const res = await authorizedApiFetch('/api/v1/bookings');
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load bookings');
      return Array.isArray(res.data) ? res.data : [];
    },
  });
}

export function useDoctorSlots(doctorId?: string) {
  const effectiveDoctorId = doctorId || getAuthSession()?.user?.id;
  return useQuery({
    queryKey: ['doctor', 'slots', effectiveDoctorId],
    enabled: Boolean(effectiveDoctorId),
    queryFn: async () => {
      const res = await authorizedApiFetch(
        `/api/v1/bookings/doctors/${encodeURIComponent(effectiveDoctorId!)}/slots`,
      );
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load schedule slots');
      return Array.isArray(res.data) ? res.data : [];
    },
  });
}

export function useDoctorLedger(enabled = true) {
  return useQuery({
    queryKey: ['doctor', 'ledger'],
    enabled,
    queryFn: async () => {
      const res = await authorizedApiFetch('/api/v1/payments/doctor/ledger');
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load biweekly payout ledger');
      return res.data;
    },
  });
}

export function useConsultationDetail(consultationId?: string) {
  return useQuery({
    queryKey: ['consultation', consultationId],
    enabled: Boolean(consultationId),
    queryFn: async () => {
      const res = await authorizedApiFetch(
        `/api/v1/consultations/${encodeURIComponent(consultationId!)}`,
      );
      if (!res.ok) throw new Error(res.errorMessage || 'Consultation record not found');
      return res.data;
    },
  });
}

export function usePartnerProfile(enabled = true) {
  return useQuery({
    queryKey: ['partner', 'profile'],
    enabled,
    queryFn: async () => {
      const res = await authorizedApiFetch('/api/v1/partners/me/profile');
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load partner facility profile');
      return res.data;
    },
  });
}

export function useUpdatePartnerProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const res = await authorizedApiFetch('/api/v1/partners/me/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to save partner facility profile');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['partner', 'profile'] });
    },
  });
}

export function usePartnerFulfillments(enabled = true) {
  return useQuery({
    queryKey: ['partner', 'fulfillments'],
    enabled,
    staleTime: 10_000,
    queryFn: async () => {
      const res = await authorizedApiFetch('/api/v1/partners/fulfillments');
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load fulfillment history');
      return Array.isArray(res.data) ? res.data : [];
    },
  });
}

export async function runPortalGlobalSearch(query: string) {
  const res = await authorizedApiFetch<{ results?: any[] }>(
    `/api/v1/search?q=${encodeURIComponent(query)}`,
  );
  if (!res.ok || !Array.isArray(res.data?.results)) return [];
  return res.data.results.map((hit) =>
    hit && typeof hit.href === 'string'
      ? { ...hit, href: normalizePortalRoutePath(hit.href, '/') }
      : hit,
  );
}

export async function submitPortalSupportTicket(payload: {
  subject: string;
  category: string;
  message: string;
}) {
  const res = await authorizedApiFetch<{ message?: string }>('/api/v1/support/tickets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return {
    ok: res.ok,
    message: res.ok ? res.data?.message : res.errorMessage,
  };
}

export interface ActiveServiceLocation {
  id: string;
  state: string;
  cities: string[];
  is_active: boolean;
  emergency_number?: string | null;
  ambulance_number?: string | null;
  effective_emergency_number: string;
  effective_ambulance_number: string;
  uses_general_fallback?: boolean;
}

export function useServiceLocations(enabled = true) {
  return useQuery<{
    general_emergency: { emergency_number: string; ambulance_number: string };
    locations: ActiveServiceLocation[];
  }>({
    queryKey: ['public', 'service-locations'],
    enabled,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await authorizedApiFetch<{
        general_emergency?: { emergency_number: string; ambulance_number: string };
        locations?: ActiveServiceLocation[];
      }>('/api/v1/locations');
      if (!res.ok || !res.data) {
        return {
          general_emergency: { emergency_number: '112', ambulance_number: '767' },
          locations: [],
        };
      }
      return {
        general_emergency: res.data.general_emergency || {
          emergency_number: '112',
          ambulance_number: '767',
        },
        locations: Array.isArray(res.data.locations) ? res.data.locations : [],
      };
    },
  });
}

export function usePlatformAnnouncements(enabled = true) {
  return useQuery({
    queryKey: ['user', 'announcements'],
    enabled,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await authorizedApiFetch('/api/v1/users/me/announcements');
      if (!res.ok) return [];
      return Array.isArray(res.data) ? res.data : [];
    },
  });
}

export function useMySupportTickets(enabled = true) {
  return useQuery({
    queryKey: ['support', 'my-tickets'],
    enabled,
    queryFn: async () => {
      const res = await authorizedApiFetch('/api/v1/support/tickets');
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load support tickets');
      return Array.isArray(res.data) ? res.data : [];
    },
  });
}

export function useUserPreferences(enabled = true) {
  return useQuery({
    queryKey: ['user', 'preferences'],
    enabled,
    queryFn: async () => {
      const res = await authorizedApiFetch('/api/v1/users/me/preferences');
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load user preferences');
      return res.data;
    },
  });
}

export function useUpdateUserPreferences() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const res = await authorizedApiFetch('/api/v1/users/me/preferences', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to update preferences');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['user', 'preferences'] });
    },
  });
}

export function usePatientSessions(enabled = true) {
  return useQuery({
    queryKey: ['user', 'sessions'],
    enabled,
    queryFn: async () => {
      const deviceId = getOrCreateClientDeviceId();
      const res = await authorizedApiFetch('/api/v1/users/me/sessions', {
        headers: { 'x-device-id': deviceId },
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load active sessions');
      return res.data;
    },
  });
}

export function useRevokeOtherSessions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const deviceId = getOrCreateClientDeviceId();
      const res = await authorizedApiFetch('/api/v1/users/me/sessions/revoke-others', {
        method: 'POST',
        headers: { 'x-device-id': deviceId },
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to sign out other devices');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['user', 'sessions'] });
    },
  });
}

export function useRevokeSpecificSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (sessionId: string) => {
      const deviceId = getOrCreateClientDeviceId();
      const res = await authorizedApiFetch(
        `/api/v1/users/me/sessions/${encodeURIComponent(sessionId)}/revoke`,
        {
          method: 'POST',
          headers: { 'x-device-id': deviceId },
        },
      );
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to sign out selected device');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['user', 'sessions'] });
    },
  });
}

export function useDeactivateAccount() {
  return useMutation({
    mutationFn: async (payload: { confirm: boolean; reason?: string }) => {
      const res = await authorizedApiFetch('/api/v1/users/me/deactivate', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to deactivate account');
      return res.data;
    },
  });
}

export function useRequestDeleteOtp() {
  return useMutation({
    mutationFn: async () => {
      const res = await authorizedApiFetch('/api/v1/users/me/delete/request-otp', {
        method: 'POST',
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to send deletion verification OTP');
      return res.data;
    },
  });
}

export function useConfirmDeleteAccount() {
  return useMutation({
    mutationFn: async (payload: { otp: string; confirmation_phrase: string; reason?: string }) => {
      const res = await authorizedApiFetch('/api/v1/users/me/delete/confirm', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to verify OTP or delete account');
      return res.data;
    },
  });
}

export interface PlatformPricingConfig {
  general_consultation_fee: number;
  general_followup_fee: number;
  mental_health_consultation_fee: number;
  mental_health_followup_fee: number;
  platform_commission_percent: number;
}

export function usePlatformPricing(enabled = true) {
  return useQuery<PlatformPricingConfig>({
    queryKey: ['public', 'pricing'],
    enabled,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await authorizedApiFetch<PlatformPricingConfig>('/api/v1/pricing');
      if (!res.ok || !res.data) {
        return {
          general_consultation_fee: 10000,
          general_followup_fee: 5000,
          mental_health_consultation_fee: 15000,
          mental_health_followup_fee: 7500,
          platform_commission_percent: 20,
        };
      }
      return res.data;
    },
  });
}

export function useNigerianBanks(enabled = true) {
  return useQuery<Array<{ name: string; code: string }>>({
    queryKey: ['doctor', 'banks'],
    enabled,
    staleTime: 60 * 60 * 1000,
    queryFn: async () => {
      const res = await authorizedApiFetch<Array<{ name: string; code: string }>>(
        '/api/v1/doctors/banks',
      );
      if (!res.ok || !Array.isArray(res.data)) return [];
      return res.data;
    },
  });
}

export async function resolveDoctorBankAccount(accountNumber: string, bankCode: string) {
  const res = await authorizedApiFetch<{
    resolved: boolean;
    account_name?: string;
    account_number?: string;
    bank_code?: string;
    message?: string;
  }>(
    `/api/v1/doctors/banks/resolve?account_number=${encodeURIComponent(
      accountNumber,
    )}&bank_code=${encodeURIComponent(bankCode)}`,
  );
  if (!res.ok || !res.data) {
    return {
      resolved: false,
      message: res.errorMessage || 'Unable to verify account details.',
    };
  }
  return res.data;
}

export function useCancelBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ bookingId, reason }: { bookingId: string; reason?: string }) => {
      const res = await authorizedApiFetch(`/api/v1/bookings/${encodeURIComponent(bookingId)}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify(reason ? { reason } : {}),
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to cancel appointment');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['bookings'] });
      void qc.invalidateQueries({ queryKey: ['patient', 'dashboard'] });
      void qc.invalidateQueries({ queryKey: ['patient', 'records'] });
      void qc.invalidateQueries({ queryKey: ['doctor', 'slots'] });
    },
  });
}

export function useRescheduleBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      bookingId,
      slotId,
      doctorId,
    }: {
      bookingId: string;
      slotId: string;
      doctorId?: string;
    }) => {
      const url = `/api/v1/bookings/${encodeURIComponent(bookingId)}/reschedule`;
      const payload = JSON.stringify({
        slot_id: slotId,
        ...(doctorId ? { doctor_id: doctorId } : {}),
      });
      let res = await authorizedApiFetch(url, {
        method: 'POST',
        body: payload,
      });
      if (!res.ok && (res.status === 404 || res.status === 405)) {
        res = await authorizedApiFetch(url, {
          method: 'PATCH',
          body: payload,
        });
      }
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to reschedule appointment');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['bookings'] });
      void qc.invalidateQueries({ queryKey: ['patient', 'dashboard'] });
      void qc.invalidateQueries({ queryKey: ['patient', 'records'] });
      void qc.invalidateQueries({ queryKey: ['doctor', 'slots'] });
      void qc.invalidateQueries({ queryKey: ['user', 'notifications'] });
    },
  });
}

export function useConsultationMessages(consultationId?: string, enabled = true) {
  return useQuery<
    Array<{
      id: string;
      sender_id: string;
      sender_role: string;
      sender_name: string;
      text: string;
      timestamp: string;
    }>
  >({
    queryKey: ['consultation', consultationId, 'messages'],
    enabled: Boolean(consultationId) && enabled,
    queryFn: async () => {
      const res = await authorizedApiFetch(
        `/api/v1/consultations/${encodeURIComponent(consultationId!)}/messages`,
      );
      if (!res.ok || !Array.isArray(res.data)) return [];
      return res.data;
    },
  });
}

export interface PortalNotificationItem {
  id: string;
  category: 'ALERT' | 'ANNOUNCEMENT' | 'NOTIFICATION' | 'REMINDER';
  title: string;
  message: string;
  timestamp: string;
  href?: string;
  ctaLabel?: string;
  bookingId?: string;
}

export function useUserNotifications(enabled = true) {
  return useQuery<{
    retention_days: number;
    total: number;
    items: PortalNotificationItem[];
  }>({
    queryKey: ['user', 'notifications'],
    enabled,
    staleTime: 20_000,
    refetchInterval: 60_000,
    queryFn: async () => {
      const res = await authorizedApiFetch<{
        retention_days?: number;
        total?: number;
        items?: PortalNotificationItem[];
      }>('/api/v1/users/me/notifications');
      if (!res.ok || !res.data) {
        return { retention_days: 30, total: 0, items: [] };
      }
      return {
        retention_days: res.data.retention_days ?? 30,
        total: res.data.total ?? (Array.isArray(res.data.items) ? res.data.items.length : 0),
        items: Array.isArray(res.data.items) ? res.data.items : [],
      };
    },
  });
}

export function useMergedPortalNotifications(
  role: 'PATIENT' | 'DOCTOR' | 'PARTNER',
  enabled = true,
) {
  const notifQuery = useUserNotifications(enabled);
  const announcementsQuery = usePlatformAnnouncements(enabled);
  const patientDashboardQuery = usePatientDashboard(enabled && role === 'PATIENT');
  const bookingsQuery = useUserBookings(enabled && (role === 'PATIENT' || role === 'DOCTOR'));
  const doctorProfileQuery = useDoctorProfile(enabled && role === 'DOCTOR');
  const partnerProfileQuery = usePartnerProfile(enabled && role === 'PARTNER');

  const notifFeed = notifQuery.data;
  const announcements = announcementsQuery.data;
  const dashboard = patientDashboardQuery.data;
  const bookings = bookingsQuery.data;
  const doctorProfile = doctorProfileQuery.data;
  const partnerProfile = partnerProfileQuery.data;

  const items = useMemo<PortalNotificationItem[]>(() => {
    const map = new Map<string, PortalNotificationItem>();
    const cutoffMs = Date.now() - 30 * 24 * 60 * 60 * 1000;

    if (Array.isArray(notifFeed?.items)) {
      for (const item of notifFeed.items) {
        map.set(item.id, item);
      }
    }

    if (Array.isArray(announcements)) {
      for (const a of announcements as any[]) {
        const id = `ann-${a.id}`;
        if (map.has(id)) continue;
        const rawType = String(a?.type || 'ANNOUNCEMENT').toUpperCase();
        map.set(id, {
          id,
          category:
            rawType === 'ALERT'
              ? 'ALERT'
              : rawType === 'NOTIFICATION'
              ? 'NOTIFICATION'
              : 'ANNOUNCEMENT',
          title: a.title || (role === 'PATIENT' ? 'Platform Notice' : 'Operations Notice'),
          message: a.message || '',
          timestamp: a.created_at || new Date().toISOString(),
        });
      }
    }

    if (role === 'PATIENT') {
      const reminders = Array.isArray(dashboard?.followup_reminders)
        ? dashboard.followup_reminders
        : [];
      for (const r of reminders) {
        const id = `rem-${r.id || r.consultation_id || r.title}`;
        if (map.has(id)) continue;
        map.set(id, {
          id,
          category: 'REMINDER',
          title: r.title || 'Clinical Follow-Up Reminder',
          message:
            r.message ||
            `You have an active follow-up eligibility window${
              r.doctor_name ? ` with ${r.doctor_name}` : ''
            }.`,
          timestamp: r.due_at || r.created_at || new Date().toISOString(),
          href: '/book?new=1&followup=1',
          ctaLabel: 'Book Follow-Up',
        });
      }

      const combinedBookings = [
        ...(Array.isArray(bookings) ? bookings : []),
        ...(Array.isArray(dashboard?.upcoming_bookings) ? dashboard.upcoming_bookings : []),
        ...(Array.isArray(dashboard?.recent_consultations) ? dashboard.recent_consultations : []),
      ];
      for (const b of combinedBookings) {
        if (!b?.id) continue;
        const id = `bkg-${b.id}`;
        if (map.has(id)) continue;
        const statusLabel = b.effective_status || b.status;
        map.set(id, {
          id,
          category: 'REMINDER',
          title: `Appointment (${statusLabel})`,
          message: b.doctor
            ? `Session with ${b.doctor.name} (${b.doctor.public_id})`
            : 'Instant Lobby Consultation.',
          timestamp: b.slot?.start_time || b.created_at || new Date().toISOString(),
          href: `/book?booking=${encodeURIComponent(b.id)}`,
          ctaLabel: 'View Appointment',
          bookingId: b.id,
        });
      }
    } else if (role === 'DOCTOR') {
      const verStatus = doctorProfile?.verification_status || 'PENDING';
      const verId = `doc-ver-${doctorProfile?.doctor_profile?.id || doctorProfile?.id || 'me'}-${verStatus}`;
      if (!map.has(verId) && doctorProfile) {
        map.set(verId, {
          id: verId,
          category: verStatus === 'REJECTED' ? 'ALERT' : 'NOTIFICATION',
          title:
            verStatus === 'VERIFIED'
              ? 'Clinician Credentials Verified'
              : verStatus === 'REJECTED'
              ? 'MDCN Verification Requires Action'
              : 'MDCN Verification Pending Admin Vetting',
          message:
            verStatus === 'VERIFIED'
              ? 'Your regulatory license and clinical profile are active.'
              : verStatus === 'REJECTED'
              ? doctorProfile?.doctor_profile?.rejection_reason ||
                'Operations requested clarification on your credentials.'
              : doctorProfile?.doctor_profile?.profile_completed
              ? 'Your credentials have been submitted and are under Admin clinical review.'
              : 'Complete all onboarding sections to submit for Admin vetting.',
          timestamp: doctorProfile?.doctor_profile?.updated_at || new Date().toISOString(),
          href: verStatus === 'VERIFIED' ? '/profile' : '/onboarding',
          ctaLabel: verStatus === 'VERIFIED' ? 'View Profile' : 'Open Onboarding Setup',
        });
      }

      if (Array.isArray(bookings)) {
        for (const b of bookings as any[]) {
          if (!b?.id) continue;
          const id = `bkg-${b.id}`;
          if (map.has(id)) continue;
          const statusLabel = b.effective_status || b.status;
          map.set(id, {
            id,
            category: 'REMINDER',
            title: `Consultation (${statusLabel})`,
            message: `${b.patient?.name || 'Patient'} (${b.patient?.public_id || 'PAT'}) • ${b.booking_type}`,
            timestamp: b.slot?.start_time || b.created_at || new Date().toISOString(),
            href: `/consultations?booking=${encodeURIComponent(b.id)}`,
            ctaLabel: 'View Appointment',
            bookingId: b.id,
          });
        }
      }
    } else if (role === 'PARTNER') {
      const verStatus = partnerProfile?.verification_status || 'PENDING';
      const isComplete = Boolean(partnerProfile?.partner_profile?.profile_completed);
      const verId = `partner-ver-${partnerProfile?.partner_profile?.id || partnerProfile?.id || 'me'}-${verStatus}`;
      if (!map.has(verId) && partnerProfile) {
        map.set(verId, {
          id: verId,
          category: verStatus === 'REJECTED' ? 'ALERT' : 'NOTIFICATION',
          title:
            verStatus === 'VERIFIED'
              ? 'Facility Accreditation Approved'
              : verStatus === 'REJECTED'
              ? 'Facility Accreditation Requires Attention'
              : 'Facility Accreditation Pending Admin Vetting',
          message:
            verStatus === 'VERIFIED'
              ? 'Your facility accreditation is verified for Patient ID lookup and fulfillment.'
              : verStatus === 'REJECTED'
              ? partnerProfile?.partner_profile?.rejection_reason ||
                'Operations requested clarification on your facility license or details.'
              : isComplete
              ? 'Your facility details and license documents have been submitted to Admin Ops for review.'
              : 'Complete all partner onboarding sections to submit for Admin vetting.',
          timestamp: partnerProfile?.partner_profile?.updated_at || new Date().toISOString(),
          href: verStatus === 'VERIFIED' ? '/profile' : '/onboarding',
          ctaLabel:
            verStatus === 'VERIFIED'
              ? 'View Profile'
              : isComplete
              ? 'Review Submitted Profile'
              : 'Complete Onboarding',
        });
      }
    }

    return Array.from(map.values())
      .filter((it) => {
        const ms = new Date(it.timestamp).getTime();
        return Number.isFinite(ms) && ms >= cutoffMs;
      })
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [announcements, bookings, dashboard, doctorProfile, notifFeed, partnerProfile, role]);

  const anyLoading =
    notifQuery.isLoading ||
    announcementsQuery.isLoading ||
    (role === 'PATIENT' && (patientDashboardQuery.isLoading || bookingsQuery.isLoading)) ||
    (role === 'DOCTOR' && (doctorProfileQuery.isLoading || bookingsQuery.isLoading)) ||
    (role === 'PARTNER' && partnerProfileQuery.isLoading);

  return {
    items,
    total: items.length,
    retention_days: notifFeed?.retention_days ?? 30,
    isLoading: anyLoading && items.length === 0,
  };
}
