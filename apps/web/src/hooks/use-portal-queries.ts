'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedApiFetch, getAuthSession } from '@/lib/api-client';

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
    refetchInterval: 15_000,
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

export function useDoctorQueue(enabled = true) {
  return useQuery({
    queryKey: ['doctor', 'queue'],
    enabled,
    refetchInterval: 15_000,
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

export async function runPortalGlobalSearch(query: string) {
  const res = await authorizedApiFetch<{ results?: any[] }>(
    `/api/v1/search?q=${encodeURIComponent(query)}`,
  );
  if (!res.ok || !Array.isArray(res.data?.results)) return [];
  return res.data.results;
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
