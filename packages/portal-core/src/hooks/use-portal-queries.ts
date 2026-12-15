'use client';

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
      const res = await authorizedApiFetch(
        `/api/v1/bookings/${encodeURIComponent(bookingId)}/reschedule`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            slot_id: slotId,
            ...(doctorId ? { doctor_id: doctorId } : {}),
          }),
        },
      );
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to reschedule appointment');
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
