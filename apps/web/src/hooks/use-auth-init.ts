/**
 * Auth initializer — attempts a silent refresh on page load.
 *
 * Since the access token lives only in memory, a page refresh loses it.
 * This hook calls the refresh endpoint (which reads the HttpOnly cookie)
 * to restore the session without requiring re-login.
 */

import { useEffect, useState } from 'react';
import { refreshAccessToken } from '@/lib/api';
import { tokenManager } from '@/lib/token-manager';
import { getUserProfile } from '@/features/profile/api/profile-api';
import { updateStoredUser } from '@/lib/utils/storage';

export function useAuthInit() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const silentRefresh = async () => {
      // If there's a stored user, try to restore the session via cookie
      const storedUser = localStorage.getItem('user');
      if (!storedUser) {
        setIsReady(true);
        return;
      }

      try {
        // Shared with the API client, so StrictMode's second run reuses this call.
        await refreshAccessToken();
        // Refresh verification flags so a stale banner self-heals without re-login.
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
      } catch {
        // Cookie expired or invalid — user will be redirected to login
        tokenManager.clear();
        localStorage.removeItem('user');
        localStorage.removeItem('organization');
      } finally {
        setIsReady(true);
      }
    };

    void silentRefresh();
  }, []);

  return { isReady };
}
