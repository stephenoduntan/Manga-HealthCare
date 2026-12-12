'use client';

export interface AdminAuthSession {
  access_token: string;
  refresh_token?: string;
  next_route?: string;
  user: {
    id: string;
    public_id: string;
    role: string;
    name: string;
    email?: string;
    rbac_role?: string;
    permissions?: string[];
    location_state?: string | null;
    location_city?: string | null;
    theme_preference?: 'LIGHT' | 'DARK';
    admin_profile?: {
      rbac_role: string;
      permissions: string[];
      is_active: boolean;
    } | null;
  };
}

const ADMIN_SESSION_KEY = 'manga_admin_auth_session_v1';

export function getAdminApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
}

export function getAdminSession(): AdminAuthSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ADMIN_SESSION_KEY);
    return raw ? (JSON.parse(raw) as AdminAuthSession) : null;
  } catch {
    return null;
  }
}

export function saveAdminSession(session: AdminAuthSession): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event('manga-admin-session-updated'));
}

export function clearAdminSession(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(ADMIN_SESSION_KEY);
}

export async function logoutAdminSession(): Promise<void> {
  const session = getAdminSession();
  if (session) {
    await adminApiFetch('/api/v1/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: session.refresh_token }),
    });
  }
  clearAdminSession();
}

export interface AdminApiResponse<T = any> {
  ok: boolean;
  status: number;
  data: T | null;
  errorMessage?: string;
  networkError?: boolean;
}

function extractAdminError(data: any, status: number): string {
  const baseUrl = getAdminApiBaseUrl();
  if (status === 404) {
    const raw = data?.message
      ? Array.isArray(data.message)
        ? data.message.join(', ')
        : String(data.message)
      : 'Endpoint not found';
    return `${raw} (API target: ${baseUrl} may be running an older build — restart or redeploy @manga/backend).`;
  }
  if (data?.message) {
    return Array.isArray(data.message) ? data.message.join(', ') : String(data.message);
  }
  if (status === 401) return 'Unauthorized staff credentials, OTP, or 2FA code.';
  if (status === 403) return 'Forbidden: ADMIN role is required.';
  if (status === 429) return 'Rate limit exceeded. Wait before requesting another OTP.';
  return `Request failed with status ${status}.`;
}

function getAdminClientDeviceId(): string {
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

export async function adminApiFetch<T = any>(
  path: string,
  init: RequestInit = {},
): Promise<AdminApiResponse<T>> {
  const session = getAdminSession();
  const buildHeaders = (token?: string): HeadersInit => ({
    'Content-Type': 'application/json',
    'x-device-id': getAdminClientDeviceId(),
    ...(init.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });

  try {
    let response = await fetch(`${getAdminApiBaseUrl()}${path}`, {
      ...init,
      credentials: 'include',
      headers: buildHeaders(session?.access_token),
    });

    if (response.status === 401 && session?.refresh_token) {
      const refreshRes = await fetch(`${getAdminApiBaseUrl()}/api/v1/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ refresh_token: session.refresh_token }),
      });
      if (refreshRes.ok) {
        const refreshed = (await refreshRes.json()) as { access_token: string; refresh_token?: string };
        const updated: AdminAuthSession = {
          ...session,
          access_token: refreshed.access_token,
          refresh_token: refreshed.refresh_token || session.refresh_token,
        };
        saveAdminSession(updated);
        response = await fetch(`${getAdminApiBaseUrl()}${path}`, {
          ...init,
          credentials: 'include',
          headers: buildHeaders(updated.access_token),
        });
      } else {
        clearAdminSession();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('manga-admin-session-expired'));
        }
      }
    } else if (response.status === 401 && session) {
      clearAdminSession();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('manga-admin-session-expired'));
      }
    }

    const data = await response.json().catch(() => null);
    return {
      ok: response.ok,
      status: response.status,
      data,
      ...(!response.ok ? { errorMessage: extractAdminError(data, response.status) } : {}),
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
