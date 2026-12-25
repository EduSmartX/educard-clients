import { useMemo, useSyncExternalStore } from 'react';
import { getSessionOrganization, getSessionUser, subscribeSession } from '@/lib/auth-session';

export type { Organization, User } from '@/lib/auth-session';

/** The signed-in user and their organization (kept in memory, in sync across tabs). */
export function useAuth() {
  const user = useSyncExternalStore(subscribeSession, getSessionUser);
  const organization = useSyncExternalStore(subscribeSession, getSessionOrganization);
  return useMemo(() => ({ user, organization }), [user, organization]);
}
