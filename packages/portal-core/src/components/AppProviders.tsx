'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  authorizedApiFetch,
  clearAuthSession,
  getApiBaseUrl,
  getAuthSession,
  saveAuthSession,
} from '@manga/portal-core/lib/api-client';

interface PortalContextValue {
  theme: 'LIGHT' | 'DARK';
  toggleTheme: () => void;
  setTheme: (next: 'LIGHT' | 'DARK') => void;
  location: { state: string; city: string };
  updateLocation: (next: { state: string; city: string }) => Promise<void>;
}

const PortalPreferencesContext = createContext<PortalContextValue>({
  theme: 'LIGHT',
  toggleTheme: () => undefined,
  setTheme: () => undefined,
  location: { state: 'Lagos', city: 'Lagos' },
  updateLocation: async () => undefined,
});

export function usePortalPreferences() {
  return useContext(PortalPreferencesContext);
}

const THEME_STORAGE_KEY = 'manga_portal_theme_v1';
const LOCATION_STORAGE_KEY = 'manga_portal_location_v1';
const LAST_ACTIVITY_STORAGE_KEY = 'manga_portal_last_activity_v1';
const INACTIVITY_TIMEOUT_MS = 45 * 60 * 1000; // 45 minutes

function resolvePortalAuthPath(pathname: string, role?: string): string {
  if (pathname.startsWith('/doctor') || role === 'DOCTOR' || role === 'THERAPIST' || role === 'LOCUM') {
    return '/doctor/auth?reason=inactivity';
  }
  if (pathname.startsWith('/partner') || role === 'PARTNER') {
    return '/partner/auth?reason=inactivity';
  }
  return '/patient/auth?reason=inactivity';
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 15_000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  );

  const [theme, setThemeState] = useState<'LIGHT' | 'DARK'>('LIGHT');
  const [location, setLocationState] = useState<{ state: string; city: string }>({
    state: 'Lagos',
    city: 'Lagos',
  });

  useEffect(() => {
    const session = getAuthSession();
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    const sessionTheme = session?.user?.theme_preference;
    const initialTheme =
      savedTheme === 'DARK' || savedTheme === 'LIGHT'
        ? savedTheme
        : sessionTheme === 'DARK'
        ? 'DARK'
        : 'LIGHT';
    setThemeState(initialTheme);
    document.documentElement.dataset.theme = initialTheme === 'DARK' ? 'dark' : 'light';
    if (initialTheme === 'DARK') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    try {
      const savedLoc = window.localStorage.getItem(LOCATION_STORAGE_KEY);
      if (savedLoc) {
        const parsed = JSON.parse(savedLoc);
        if (parsed?.state && parsed?.city) {
          setLocationState({ state: parsed.state, city: parsed.city });
          return;
        }
      }
    } catch {
      // ignore
    }

    if (session?.user?.location_state || session?.user?.location_city) {
      setLocationState({
        state: session.user.location_state || 'Lagos',
        city: session.user.location_city || 'Lagos',
      });
    }
  }, []);

  // 45-minute inactivity auto-logout across Patient, Doctor, and Partner portals
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let loggingOut = false;
    let lastWriteMs = 0;

    const triggerInactivityLogout = (role?: string) => {
      if (loggingOut) return;
      loggingOut = true;
      const existingSession = getAuthSession();
      const currentPath = window.location.pathname || '/';
      window.localStorage.removeItem(LAST_ACTIVITY_STORAGE_KEY);
      clearAuthSession();
      queryClient.clear();

      if (existingSession?.refresh_token) {
        void fetch(`${getApiBaseUrl()}/api/v1/auth/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          keepalive: true,
          body: JSON.stringify({ refresh_token: existingSession.refresh_token }),
        }).catch(() => undefined);
      }

      if (!currentPath.endsWith('/auth')) {
        window.location.replace(resolvePortalAuthPath(currentPath, role));
      }
    };

    const checkInactivity = (): boolean => {
      const session = getAuthSession();
      if (!session?.access_token) {
        window.localStorage.removeItem(LAST_ACTIVITY_STORAGE_KEY);
        return false;
      }
      const raw = Number(window.localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY) || '0');
      if (!Number.isFinite(raw) || raw <= 0) {
        window.localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(Date.now()));
        return false;
      }
      if (Date.now() - raw >= INACTIVITY_TIMEOUT_MS) {
        void triggerInactivityLogout(session.user?.role);
        return true;
      }
      return false;
    };

    const recordActivity = () => {
      const session = getAuthSession();
      if (!session?.access_token) return;
      if (checkInactivity()) return;
      const now = Date.now();
      if (now - lastWriteMs >= 15_000) {
        lastWriteMs = now;
        window.localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(now));
      }
    };

    const handleSessionUpdated = () => {
      const session = getAuthSession();
      if (session?.access_token) {
        window.localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(Date.now()));
        lastWriteMs = Date.now();
        loggingOut = false;
      } else {
        window.localStorage.removeItem(LAST_ACTIVITY_STORAGE_KEY);
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        checkInactivity();
      }
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        checkInactivity();
      }
    };

    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      if (window.location.pathname.endsWith('/auth') && params.get('reason') === 'inactivity') {
        window.history.pushState({ inactivityLocked: true }, '', window.location.href);
        return;
      }
      checkInactivity();
    };

    if (
      window.location.pathname.endsWith('/auth') &&
      new URLSearchParams(window.location.search).get('reason') === 'inactivity'
    ) {
      window.history.pushState({ inactivityLocked: true }, '', window.location.href);
    }

    checkInactivity();

    const activityEvents: Array<keyof WindowEventMap> = [
      'mousemove',
      'mousedown',
      'keydown',
      'touchstart',
      'scroll',
    ];
    for (const evt of activityEvents) {
      window.addEventListener(evt, recordActivity, { passive: true });
    }
    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('popstate', handlePopState);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('manga-web-session-updated', handleSessionUpdated);

    const intervalId = window.setInterval(() => {
      checkInactivity();
    }, 30_000);

    return () => {
      for (const evt of activityEvents) {
        window.removeEventListener(evt, recordActivity);
      }
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('popstate', handlePopState);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('manga-web-session-updated', handleSessionUpdated);
      window.clearInterval(intervalId);
    };
  }, [queryClient]);

  const persistPreferences = useCallback(
    async (patch: {
      theme_preference?: 'LIGHT' | 'DARK';
      location_state?: string;
      location_city?: string;
    }) => {
      const session = getAuthSession();
      if (!session?.access_token) return;
      saveAuthSession({
        ...session,
        user: {
          ...session.user,
          ...(patch.theme_preference ? { theme_preference: patch.theme_preference } : {}),
          ...(patch.location_state ? { location_state: patch.location_state } : {}),
          ...(patch.location_city ? { location_city: patch.location_city } : {}),
        },
      });
      await authorizedApiFetch('/api/v1/users/me/preferences', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
    },
    [],
  );

  const setTheme = useCallback(
    (next: 'LIGHT' | 'DARK') => {
      setThemeState(next);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
        document.documentElement.dataset.theme = next === 'DARK' ? 'dark' : 'light';
        if (next === 'DARK') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }
      void persistPreferences({ theme_preference: next });
    },
    [persistPreferences],
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'DARK' ? 'LIGHT' : 'DARK');
  }, [theme, setTheme]);

  const updateLocation = useCallback(
    async (next: { state: string; city: string }) => {
      setLocationState(next);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(next));
      }
      await persistPreferences({ location_state: next.state, location_city: next.city });
    },
    [persistPreferences],
  );

  return (
    <QueryClientProvider client={queryClient}>
      <PortalPreferencesContext.Provider
        value={{ theme, toggleTheme, setTheme, location, updateLocation }}
      >
        {children}
      </PortalPreferencesContext.Provider>
    </QueryClientProvider>
  );
}
