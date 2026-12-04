'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { authorizedApiFetch, getAuthSession, saveAuthSession } from '@/lib/api-client';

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
