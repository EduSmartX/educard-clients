/**
 * Shared Mutation Utilities for Mobile
 * Reusable error handler for React Query mutations.
 */

import {
  getErrorMessage,
  isDeletedDuplicateError,
  isOfflineError,
  parseError,
} from '@educard/shared';

import { showToast } from '@/utils/toast';

/** Standard mutation options passed to CRUD hooks */
export interface MutationOptions {
  onSuccess?: () => void;
  onError?: (error: unknown, fieldErrors?: Record<string, string>) => void;
}

export const OFFLINE_SAVE_MESSAGE =
  "You're offline, so nothing was saved. Your changes are still here: try again when you're back online.";

/**
 * Centralized mutation error handler for mobile: one toast with the server's reasons
 * (the same text web shows). Offline, nothing was sent, so the save is reported as not
 * saved; with no answer from the server the shared message asks the user to refresh.
 */
export function handleMutationError(
  error: unknown,
  fallbackMessage: string,
  onError?: (error: unknown, fieldErrors?: Record<string, string>) => void,
): void {
  // Skip toast for deleted duplicate errors — handled by reactivation dialog
  if (isDeletedDuplicateError(error)) {
    onError?.(error, undefined);
    return;
  }

  if (isOfflineError(error)) {
    showToast('error', OFFLINE_SAVE_MESSAGE);
    onError?.(error, undefined);
    return;
  }
  showToast('error', getErrorMessage(error, fallbackMessage));
  const { fieldErrors } = parseError(error);
  onError?.(
    error,
    Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined,
  );
}
