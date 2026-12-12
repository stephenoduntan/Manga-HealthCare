'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApiFetch } from '@/lib/api-client';

export function useAdminLiveOps(enabled = true) {
  return useQuery({
    queryKey: ['admin', 'live-ops'],
    enabled,
    refetchInterval: 15_000,
    queryFn: async () => {
      const res = await adminApiFetch('/api/v1/admin/live-ops');
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load live ops');
      return res.data;
    },
  });
}

export function useAdminUsers(params: {
  role?: string;
  status?: string;
  q?: string;
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: ['admin', 'users', params],
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (params.role && params.role !== 'ALL') qs.set('role', params.role);
      if (params.status && params.status !== 'ALL') qs.set('status', params.status);
      if (params.q?.trim()) qs.set('q', params.q.trim());
      qs.set('page', String(params.page || 1));
      qs.set('limit', String(params.limit || 25));
      const res = await adminApiFetch(`/api/v1/admin/users?${qs.toString()}`);
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load users directory');
      return res.data;
    },
  });
}

export function useAdminOnboardUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const res = await adminApiFetch('/api/v1/admin/users/onboard', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to onboard user');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'live-ops'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'activity-feed'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'verifications'] });
    },
  });
}

export function useAdminUpdateUserStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      userId,
      action,
      reason,
    }: {
      userId: string;
      action: string;
      reason?: string;
    }) => {
      const res = await adminApiFetch(`/api/v1/admin/users/${encodeURIComponent(userId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ action, reason }),
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to update user status');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'verifications'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'activity-feed'] });
    },
  });
}

export function useAdminActivityFeed(category = 'ALL', limit = 60) {
  return useQuery({
    queryKey: ['admin', 'activity-feed', category, limit],
    refetchInterval: 15_000,
    queryFn: async () => {
      const qs = new URLSearchParams({ category, limit: String(limit) });
      const res = await adminApiFetch(`/api/v1/admin/activity-feed?${qs.toString()}`);
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load activity stream');
      return res.data;
    },
  });
}

export function useAdminVerifications() {
  return useQuery({
    queryKey: ['admin', 'verifications'],
    refetchInterval: 15_000,
    queryFn: async () => {
      const [docRes, prtRes] = await Promise.all([
        adminApiFetch<any[]>('/api/v1/admin/verifications/pending?include_all=true'),
        adminApiFetch<any[]>('/api/v1/admin/verifications/partners'),
      ]);
      if (!docRes.ok && !prtRes.ok) {
        throw new Error(docRes.errorMessage || prtRes.errorMessage || 'Failed to load queues');
      }
      return {
        doctors: Array.isArray(docRes.data) ? docRes.data : [],
        partners: Array.isArray(prtRes.data) ? prtRes.data : [],
      };
    },
  });
}

export function useAdminCompliance() {
  return useQuery({
    queryKey: ['admin', 'compliance'],
    refetchInterval: 15_000,
    queryFn: async () => {
      const [redirectsRes, auditRes] = await Promise.all([
        adminApiFetch<any[]>('/api/v1/admin/compliance/emergency-redirects'),
        adminApiFetch<any[]>('/api/v1/admin/compliance/audit-trail?limit=100'),
      ]);
      if (!redirectsRes.ok && !auditRes.ok) {
        throw new Error(
          redirectsRes.errorMessage || auditRes.errorMessage || 'Failed to load compliance logs',
        );
      }
      return {
        redirects: Array.isArray(redirectsRes.data) ? redirectsRes.data : [],
        audits: Array.isArray(auditRes.data) ? auditRes.data : [],
      };
    },
  });
}

export function useAdminBookings(q = '', limit = 50) {
  return useQuery({
    queryKey: ['admin', 'bookings', q, limit],
    refetchInterval: 15_000,
    queryFn: async () => {
      const qs = new URLSearchParams({ limit: String(limit) });
      if (q.trim()) qs.set('q', q.trim());
      const res = await adminApiFetch<any[]>(`/api/v1/admin/bookings?${qs.toString()}`);
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load bookings');
      return Array.isArray(res.data) ? res.data : [];
    },
  });
}

export function useAdminAnalytics() {
  return useQuery({
    queryKey: ['admin', 'analytics'],
    refetchInterval: 30_000,
    queryFn: async () => {
      const [analyticsRes, bookingsRes] = await Promise.all([
        adminApiFetch('/api/v1/admin/analytics'),
        adminApiFetch<any[]>('/api/v1/admin/bookings?limit=25'),
      ]);
      if (!analyticsRes.ok) throw new Error(analyticsRes.errorMessage || 'Failed to load analytics');
      return {
        analytics: analyticsRes.data,
        bookings: Array.isArray(bookingsRes.data) ? bookingsRes.data : [],
      };
    },
  });
}

export function useAdminStaff() {
  return useQuery({
    queryKey: ['admin', 'staff'],
    queryFn: async () => {
      const res = await adminApiFetch<any[]>('/api/v1/admin/staff');
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load staff accounts');
      return Array.isArray(res.data) ? res.data : [];
    },
  });
}

export async function runAdminGlobalSearch(query: string) {
  const res = await adminApiFetch<{ results?: any[] }>(
    `/api/v1/search?q=${encodeURIComponent(query)}`,
  );
  if (!res.ok || !Array.isArray(res.data?.results)) return [];
  return res.data.results;
}

export async function submitAdminSupportTicket(payload: {
  subject: string;
  category: string;
  message: string;
}) {
  const res = await adminApiFetch<{ message?: string }>('/api/v1/support/tickets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return {
    ok: res.ok,
    message: res.ok ? res.data?.message : res.errorMessage,
  };
}

export function useAdminLocations() {
  return useQuery({
    queryKey: ['admin', 'locations'],
    queryFn: async () => {
      const res = await adminApiFetch<{
        general_emergency: { emergency_number: string; ambulance_number: string };
        locations: any[];
      }>('/api/v1/admin/locations');
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load locations');
      return res.data;
    },
  });
}

export function useAdminCreateLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      state: string;
      cities: string[];
      is_active?: boolean;
      emergency_number?: string;
      ambulance_number?: string;
    }) => {
      const res = await adminApiFetch('/api/v1/admin/locations', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to add location');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'locations'] });
    },
  });
}

export function useAdminUpdateGeneralEmergency() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { emergency_number: string; ambulance_number: string }) => {
      const res = await adminApiFetch('/api/v1/admin/locations/general', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to update general emergency lines');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'locations'] });
    },
  });
}

export function useAdminUpdateLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      locationId,
      ...patch
    }: {
      locationId: string;
      is_active?: boolean;
      cities?: string[];
      emergency_number?: string | null;
      ambulance_number?: string | null;
    }) => {
      const res = await adminApiFetch(`/api/v1/admin/locations/${encodeURIComponent(locationId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to update location');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'locations'] });
    },
  });
}

export function useAdminSupportTickets(status = 'ALL', q = '') {
  return useQuery({
    queryKey: ['admin', 'support-tickets', status, q],
    refetchInterval: 20_000,
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (status && status !== 'ALL') qs.set('status', status);
      if (q.trim()) qs.set('q', q.trim());
      const res = await adminApiFetch<any[]>(`/api/v1/admin/support/tickets?${qs.toString()}`);
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load support tickets');
      return Array.isArray(res.data) ? res.data : [];
    },
  });
}

export function useAdminReplySupportTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      ticketId,
      message,
      status,
    }: {
      ticketId: string;
      message: string;
      status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
    }) => {
      const res = await adminApiFetch<{ message?: string }>(
        `/api/v1/admin/support/tickets/${encodeURIComponent(ticketId)}/reply`,
        {
          method: 'POST',
          body: JSON.stringify({ message, status }),
        },
      );
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to send ticket reply');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'support-tickets'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'activity-feed'] });
    },
  });
}

export function useAdminSendVerificationFeedback() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      profileId,
      entity_type,
      subject,
      message,
    }: {
      profileId: string;
      entity_type: 'DOCTOR' | 'PARTNER';
      subject?: string;
      message: string;
    }) => {
      const res = await adminApiFetch<{ message?: string }>(
        `/api/v1/admin/verifications/${encodeURIComponent(profileId)}/feedback`,
        {
          method: 'POST',
          body: JSON.stringify({ entity_type, subject, message }),
        },
      );
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to send credential feedback email');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'verifications'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'activity-feed'] });
    },
  });
}

export function useAdminCommunications(audience = 'ALL_FILTER', type = 'ALL') {
  return useQuery({
    queryKey: ['admin', 'communications', audience, type],
    queryFn: async () => {
      const qs = new URLSearchParams({ audience, type });
      const res = await adminApiFetch<any[]>(`/api/v1/admin/communications?${qs.toString()}`);
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load communications');
      return Array.isArray(res.data) ? res.data : [];
    },
  });
}

export function useAdminCreateCommunication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      title: string;
      message: string;
      type: 'ANNOUNCEMENT' | 'ALERT' | 'NOTIFICATION';
      target_audience: 'ALL' | 'PATIENT' | 'DOCTOR' | 'PARTNER';
      send_email: boolean;
      is_active: boolean;
    }) => {
      const res = await adminApiFetch('/api/v1/admin/communications', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to publish communication');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'communications'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'activity-feed'] });
    },
  });
}

export function useAdminUpdateCommunication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...patch
    }: {
      id: string;
      is_active?: boolean;
      title?: string;
      message?: string;
    }) => {
      const res = await adminApiFetch(`/api/v1/admin/communications/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to update communication');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'communications'] });
    },
  });
}

export function useAdminDeleteCommunication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await adminApiFetch(`/api/v1/admin/communications/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to delete communication');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'communications'] });
    },
  });
}

export function useAdminUserDetails(userId: string | null) {
  return useQuery({
    queryKey: ['admin', 'user-details', userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const res = await adminApiFetch<any>(
        `/api/v1/admin/users/${encodeURIComponent(userId!)}/details`,
      );
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load user details & analytics');
      return res.data;
    },
  });
}

export function useAdminMessageUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      userId,
      subject,
      message,
    }: {
      userId: string;
      subject?: string;
      message: string;
    }) => {
      const res = await adminApiFetch<{ message?: string }>(
        `/api/v1/admin/users/${encodeURIComponent(userId)}/message`,
        {
          method: 'POST',
          body: JSON.stringify({ subject, message }),
        },
      );
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to send message to user');
      return res.data;
    },
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: ['admin', 'user-details', vars.userId] });
      void qc.invalidateQueries({ queryKey: ['admin', 'activity-feed'] });
    },
  });
}

export function useAdminMyProfile() {
  return useQuery({
    queryKey: ['admin', 'me', 'profile'],
    queryFn: async () => {
      const res = await adminApiFetch<any>('/api/v1/admin/me/profile');
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load profile details');
      return res.data;
    },
  });
}

export function useUpdateAdminMyProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { phone?: string; gender?: string | null }) => {
      const res = await adminApiFetch<any>('/api/v1/admin/me/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to save profile details');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'me', 'profile'] });
    },
  });
}

export function useUpdateAdminNotifications() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (notification_preferences: Record<string, boolean>) => {
      const res = await adminApiFetch<any>('/api/v1/admin/me/notifications', {
        method: 'PATCH',
        body: JSON.stringify({ notification_preferences }),
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to update notification settings');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'me', 'profile'] });
    },
  });
}

export function useAdminPricingConfig() {
  return useQuery({
    queryKey: ['admin', 'pricing-config'],
    queryFn: async () => {
      const res = await adminApiFetch<any>('/api/v1/admin/pricing-config');
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load platform pricing settings');
      return res.data;
    },
  });
}

export function useUpdateAdminPricingConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      general_consultation_fee: number;
      general_followup_fee: number;
      mental_health_consultation_fee: number;
      mental_health_followup_fee: number;
      platform_commission_percent: number;
    }) => {
      const res = await adminApiFetch<any>('/api/v1/admin/pricing-config', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to save platform pricing settings');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'pricing-config'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'analytics'] });
    },
  });
}

export function getOrCreateAdminDeviceId(): string {
  if (typeof window === 'undefined') return 'server-ssr';
  try {
    const key = 'manga_admin_device_id_v1';
    let existing = window.localStorage.getItem(key);
    if (!existing) {
      existing =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `adm-dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return 'admin-browser';
  }
}

export function useAdminSessions(enabled = true) {
  return useQuery({
    queryKey: ['admin', 'sessions'],
    enabled,
    queryFn: async () => {
      const deviceId = getOrCreateAdminDeviceId();
      const res = await adminApiFetch<any>('/api/v1/users/me/sessions', {
        headers: { 'x-device-id': deviceId },
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to load active sessions');
      return res.data;
    },
  });
}

export function useRevokeSpecificAdminSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (sessionId: string) => {
      const deviceId = getOrCreateAdminDeviceId();
      const res = await adminApiFetch<any>(
        `/api/v1/users/me/sessions/${encodeURIComponent(sessionId)}/revoke`,
        {
          method: 'POST',
          headers: { 'x-device-id': deviceId },
        },
      );
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to remove device session');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'sessions'] });
    },
  });
}

export function useRevokeOtherAdminSessions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const deviceId = getOrCreateAdminDeviceId();
      const res = await adminApiFetch<any>('/api/v1/users/me/sessions/revoke-others', {
        method: 'POST',
        headers: { 'x-device-id': deviceId },
      });
      if (!res.ok) throw new Error(res.errorMessage || 'Failed to remove other devices');
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'sessions'] });
    },
  });
}
