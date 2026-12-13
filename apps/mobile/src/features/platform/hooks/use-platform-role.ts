/**
 * Which EduCard role is signed in. Admins run the console; agents see their own schools
 * (orders read-only); engineers only work the complaints assigned to them.
 */

import { USER_ROLES } from '@educard/shared';

import { useAuthStore } from '@/lib/auth-store';

export function usePlatformRole() {
  const role = useAuthStore(state => state.user?.role?.toLowerCase() ?? '');
  return {
    isAdmin: role === USER_ROLES.EDUCARD_ADMIN,
    isAgent: role === USER_ROLES.EDUCARD_AGENT,
    isEngineer: role === USER_ROLES.EDUCARD_ENGINEER,
  };
}
