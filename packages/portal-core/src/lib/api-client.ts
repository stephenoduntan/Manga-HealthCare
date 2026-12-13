'use client';

export interface StoredAuthUser {
  id: string;
  public_id: string;
  role: 'PATIENT' | 'DOCTOR' | 'THERAPIST' | 'LOCUM' | 'ADMIN' | 'PARTNER';
  name: string;
  phone: string;
  email?: string;
  telemedicine_consent: boolean;
  ndpr_consent: boolean;
  onboarding_tour_completed?: boolean;
  location_state?: string | null;
  location_city?: string | null;
  theme_preference?: 'LIGHT' | 'DARK';
  verification_status?: 'PENDING' | 'VERIFIED' | 'REJECTED';
  rbac_role?: string;
  permissions?: string[];
  doctor_profile?: {
    verification_status?: 'PENDING' | 'VERIFIED' | 'REJECTED';
    specialty?: string;
    mdcn_license_number?: string;
    medical_degree_details?: string;
    profile_completed?: boolean;
    is_online?: boolean;
  } | null;
  partner_profile?: {
    verification_status?: 'PENDING' | 'VERIFIED' | 'REJECTED';
    facility_name?: string;
    facility_type?: string;
    license_number?: string;
    profile_completed?: boolean;
  } | null;
}

export interface StoredAuthSession {
  access_token: string;
  refresh_token?: string;
  user: StoredAuthUser;
}

const SESSION_KEY = 'manga_web_auth_session_v1';

export function getApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
}

export function formatEditablePhone(phone?: string | null): string {
  if (!phone) return '';
  const trimmed = phone.trim();
  if (!trimmed || trimmed.startsWith('UNSET:')) {
    return '';
  }
  if (
    trimmed.startsWith('+234') &&
    trimmed.length === 14 &&
    trimmed !== '+2348000000001' &&
    !/^\+234(70|80|81|90|91)\d{8}$/.test(trimmed)
  ) {
    return '';
  }
  return trimmed;
}

export function getAuthSession(): StoredAuthSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as StoredAuthSession) : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(session: StoredAuthSession): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event('manga-web-session-updated'));
}

export type PortalScope = 'PATIENT' | 'DOCTOR' | 'PARTNER';

export function isRoleAuthorizedForPortal(
  role: string | undefined | null,
  portal: PortalScope,
): boolean {
  if (!role) return false;
  if (portal === 'PATIENT') return role === 'PATIENT';
  if (portal === 'DOCTOR') return role === 'DOCTOR' || role === 'THERAPIST' || role === 'LOCUM';
  if (portal === 'PARTNER') return role === 'PARTNER';
  return false;
}

export function getAuthorizedPortalUser(portal: PortalScope): StoredAuthUser | null {
  const session = getAuthSession();
  if (!session?.access_token || !session?.user) return null;
  if (!isRoleAuthorizedForPortal(session.user.role, portal)) return null;
  return session.user;
}

export function clearAuthSession(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event('manga-web-session-updated'));
}

async function tryRefreshSession(current: StoredAuthSession): Promise<StoredAuthSession | null> {
  if (!current.refresh_token) return null;
  try {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ refresh_token: current.refresh_token }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { access_token: string; refresh_token?: string };
    const updated: StoredAuthSession = {
      ...current,
      access_token: data.access_token,
      refresh_token: data.refresh_token || current.refresh_token,
    };
    saveAuthSession(updated);
    return updated;
  } catch {
    return null;
  }
}

export interface ApiResponse<T = any> {
  ok: boolean;
  status: number;
  data: T | null;
  errorMessage?: string;
  networkError?: boolean;
}

function extractErrorMessage(data: any, status: number): string {
  if (data?.message) {
    return Array.isArray(data.message) ? data.message.join(', ') : String(data.message);
  }
  if (status === 401) return 'Authentication failed. Please check your credentials or OTP.';
  if (status === 403) return 'Access denied for this role or verification status.';
  if (status === 429) return 'Too many requests. Please wait before trying again.';
  return `Request failed with status ${status}.`;
}

function getWebClientDeviceId(): string {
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

export async function authorizedApiFetch<T = any>(
  path: string,
  init: RequestInit = {},
): Promise<ApiResponse<T>> {
  const session = getAuthSession();
  const buildHeaders = (token?: string): HeadersInit => ({
    ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    'x-device-id': getWebClientDeviceId(),
    ...(init.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });

  try {
    let response = await fetch(`${getApiBaseUrl()}${path}`, {
      ...init,
      credentials: 'include',
      headers: buildHeaders(session?.access_token),
    });

    if (response.status === 401 && session?.refresh_token) {
      const refreshed = await tryRefreshSession(session);
      if (refreshed) {
        response = await fetch(`${getApiBaseUrl()}${path}`, {
          ...init,
          credentials: 'include',
          headers: buildHeaders(refreshed.access_token),
        });
      } else {
        clearAuthSession();
      }
    } else if (response.status === 401 && session) {
      clearAuthSession();
    }

    const data = await response.json().catch(() => null);
    return {
      ok: response.ok,
      status: response.status,
      data,
      ...(!response.ok ? { errorMessage: extractErrorMessage(data, response.status) } : {}),
    };
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      networkError: true,
      errorMessage: 'Unable to reach Manga Healthcare API server. Check NEXT_PUBLIC_API_URL or network connectivity.',
    };
  }
}

export async function logoutAuthorizedSession(): Promise<void> {
  const session = getAuthSession();
  if (session) {
    await authorizedApiFetch('/api/v1/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: session.refresh_token }),
    });
  }
  clearAuthSession();
}
