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
 * the profile (verification flags) updates in the background.
 */

import { useCallback, useEffect, useState } from 'react';
import { isSessionRefused } from '@educard/shared';
import { refreshAccessToken } from '@/lib/api';
import { tokenManager } from '@/lib/token-manager';
import { getUserProfile } from '@/features/profile/api/profile-api';
import { updateStoredUser } from '@/lib/utils/storage';

async function refreshStoredProfile(): Promise<void> {
  try {
    const profile = await getUserProfile();
    updateStoredUser({
      email: profile.data.email,
      phone: profile.data.phone,
      is_email_verified: profile.data.is_email_verified,
      is_mobile_verified: profile.data.is_mobile_verified,
    });
  } catch {
    // Non-fatal: keep the cached user if the profile refresh fails.
  }
}

export function useAuthInit() {
  const [isReady, setIsReady] = useState(false);
  const [unreachable, setUnreachable] = useState(false);

  const silentRefresh = useCallback(async () => {
    if (!localStorage.getItem('user')) {
      setIsReady(true);
      return;
    }
    try {
      // Shared with the API client, so StrictMode's second run reuses this call.
      await refreshAccessToken();
      setUnreachable(false);
      setIsReady(true);
      void refreshStoredProfile();
    } catch (error) {
      if (isSessionRefused(error)) {
        tokenManager.clear();
        localStorage.removeItem('user');
        localStorage.removeItem('organization');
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
