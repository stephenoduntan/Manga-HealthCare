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
