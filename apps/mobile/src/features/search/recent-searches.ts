/**
 * Results opened from search in this app session, per user, for the empty search
 * screen. Kept in memory only: nothing about searches is stored on the device, and
 * the auth store clears them at sign-out and profile switch.
 */

export interface RecentResult {
  key: string;
  title: string;
  subtitle: string;
  type: string;
  /** What to open again: the result's target and the ids it needs. */
  target: string;
  id: string;
  params: Record<string, string>;
}

const LIMIT = 5;
const recentByUser = new Map<string, RecentResult[]>();

export function getRecent(userId: string | undefined): RecentResult[] {
  return recentByUser.get(userId ?? '') ?? [];
}

export function addRecent(userId: string | undefined, entry: RecentResult) {
  const key = userId ?? '';
  const next = [
    entry,
    ...getRecent(key).filter(item => item.key !== entry.key),
  ].slice(0, LIMIT);
  recentByUser.set(key, next);
}

/** Forget every user's recent results (the signed-in user changed). */
export function clearRecentSearches(): void {
  recentByUser.clear();
}
