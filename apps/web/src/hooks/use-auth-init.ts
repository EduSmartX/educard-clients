/**
 * Auth initializer — attempts a silent refresh on page load.
 *
 * Since the access token lives only in memory, a page refresh loses it.
 * This hook calls the refresh endpoint (which reads the HttpOnly cookie)
 * to restore the session without requiring re-login.
 *
 * Only a refused refresh (401) clears the stored session. When the server cannot be
 * reached, `unreachable` is set and `retry()` tries again, so a short outage or weak
 * signal does not sign the user out. The page shows as soon as the refresh succeeds;
 * the full user and organization (kept in memory only) load in the background.
 */

import { useCallback, useEffect, useState } from 'react';
import { isSessionRefused } from '@educard/shared';
import { refreshAccessToken } from '@/lib/api';
import { authApi } from '@/lib/api/auth-api';
import { clearSession, getSessionUser } from '@/lib/auth-session';
import { tokenManager } from '@/lib/token-manager';

async function loadFullSession(): Promise<void> {
  try {
    await authApi.loadSession();
  } catch {
    // Non-fatal: the page works with the stored ID, role and name until the next load.
  }
}

export function useAuthInit() {
  const [isReady, setIsReady] = useState(false);
  const [unreachable, setUnreachable] = useState(false);

  // The refresh call is shared with the API client, so StrictMode's second run reuses it.
  const silentRefresh = useCallback(async () => {
    if (!getSessionUser()) {
      setIsReady(true);
      return;
    }
    try {
      await refreshAccessToken();
      setUnreachable(false);
      setIsReady(true);
      if (!getSessionUser()?.force_password_reset) {
        void loadFullSession();
      }
    } catch (error) {
      if (isSessionRefused(error)) {
        tokenManager.clear();
        clearSession();
        setIsReady(true);
      } else {
        setUnreachable(true);
      }
    }
  }, []);

  useEffect(() => {
    void silentRefresh();
  }, [silentRefresh]);

  const retry = useCallback(() => {
    setUnreachable(false);
    void silentRefresh();
  }, [silentRefresh]);

  return { isReady, unreachable, retry };
}
