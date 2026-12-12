'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  getAuthorizedPortalUser,
  PortalScope,
  StoredAuthUser,
} from '@manga/portal-core/lib/api-client';

/**
 * Enforces strict per-portal authentication & role isolation and blocks
 * browser Back-button / bfcache reentry after inactivity timeout or logout.
 */
export function usePortalSessionGuard(
  portal: PortalScope,
  isProtectedRoute: boolean,
  authPath: string,
) {
  const pathname = usePathname() || '/';
  const qc = useQueryClient();
  const [user, setUser] = useState<StoredAuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    const syncAndEnforce = () => {
      const authorizedUser = getAuthorizedPortalUser(portal);
      setUser(authorizedUser);
      setAuthChecked(true);

      if (isProtectedRoute && !authorizedUser && typeof window !== 'undefined') {
        qc.clear();
        if (!window.location.pathname.endsWith('/auth')) {
          window.location.replace(authPath);
        }
      }
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted || isProtectedRoute) {
        syncAndEnforce();
      }
    };

    syncAndEnforce();

    window.addEventListener('manga-web-session-updated', syncAndEnforce);
    window.addEventListener('storage', syncAndEnforce);
    window.addEventListener('popstate', syncAndEnforce);
    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('focus', syncAndEnforce);

    return () => {
      window.removeEventListener('manga-web-session-updated', syncAndEnforce);
      window.removeEventListener('storage', syncAndEnforce);
      window.removeEventListener('popstate', syncAndEnforce);
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('focus', syncAndEnforce);
    };
  }, [portal, isProtectedRoute, authPath, pathname, qc]);

  return { user, authChecked };
}
