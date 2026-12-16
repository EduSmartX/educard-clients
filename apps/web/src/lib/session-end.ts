/**
 * Ending the session on this browser after the backend has ended it everywhere
 * ("Log out of all devices", or any password change).
 *
 * Clears this tab's session, tells the other tabs to do the same (logout-event), and
 * reloads on the login page, which shows `notice` once.
 */

import { ROUTES } from '@/constants/app-config';
import { tokenManager } from '@/lib/token-manager';

const SIGNED_OUT_NOTICE_KEY = 'signed-out-notice';

/** Clear this tab's tokens and stored user, without calling the backend. */
export function clearLocalSession(): void {
  tokenManager.clear();
  localStorage.removeItem('user');
  localStorage.removeItem('organization');
}

/** Sign this browser out (every tab) and go to the login page, showing `notice` there. */
export function endSessionEverywhere(notice?: string): void {
  clearLocalSession();

  // Other tabs of this browser profile listen for this (use-storage-listener.ts)
  localStorage.setItem('logout-event', Date.now().toString());
  localStorage.removeItem('logout-event');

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
