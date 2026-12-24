/**
 * Ending the session on this browser after the backend has ended it everywhere
 * ("Log out of all devices", or any password change).
 *
 * Clears this tab's session, tells the other tabs to do the same (logout-event), and
 * reloads on the login page, which shows `notice` once.
 */

import { ROUTES, STORAGE_KEYS } from '@/constants/app-config';
import { clearSession } from '@/lib/auth-session';
import { tokenManager } from '@/lib/token-manager';

const SIGNED_OUT_NOTICE_KEY = STORAGE_KEYS.SIGNED_OUT_NOTICE;

/** Clear this tab's tokens and stored user, without calling the backend. */
export function clearLocalSession(): void {
  tokenManager.clear();
  clearSession();
}

/** Sign this browser out (every tab) and go to the login page, showing `notice` there. */
export function endSessionEverywhere(notice?: string): void {
  clearLocalSession();

  // Other tabs of this browser profile listen for this (use-storage-listener.ts)
  localStorage.setItem(STORAGE_KEYS.LOGOUT_EVENT, Date.now().toString());
  localStorage.removeItem(STORAGE_KEYS.LOGOUT_EVENT);

  // Keep the first reason: requests still in flight then fail with a generic one.
  if (notice && !sessionStorage.getItem(SIGNED_OUT_NOTICE_KEY)) {
    sessionStorage.setItem(SIGNED_OUT_NOTICE_KEY, notice);
  }
  window.location.replace(ROUTES.AUTH.LOGIN);
}

/** The notice left by endSessionEverywhere(), read once. */
export function takeSignedOutNotice(): string | null {
  const notice = sessionStorage.getItem(SIGNED_OUT_NOTICE_KEY);
  if (notice) {
    sessionStorage.removeItem(SIGNED_OUT_NOTICE_KEY);
  }
  return notice;
}
