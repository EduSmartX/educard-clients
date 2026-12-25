/**
 * Shared Mutation Utilities for Mobile
 * Reusable error handler for React Query mutations.
 */

import {
  getErrorMessage,
  isDeletedDuplicateError,
  isNetworkError,
  isOfflineError,
  parseError,
  type NormalizedError,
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
 * Centralized mutation error handler for mobile. Offline, nothing was sent, so the save
 * is reported as not saved; with no answer from the server the outcome is unknown, so
 * the shared message asks the user to refresh.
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
  if (
    isNetworkError(error) ||
    (error instanceof Error && error.message.toLowerCase().includes('timeout'))
  ) {
    showToast('error', getErrorMessage(error));
    onError?.(error, undefined);
    return;
  }

  const parsed: NormalizedError = parseError(error);
  const hasNonField = parsed.nonFieldErrors.length > 0;
  const hasFieldErrors = Object.keys(parsed.fieldErrors).length > 0;

  if (hasNonField) {
    showToast('error', parsed.nonFieldErrors.join('\n'));
  }

  if (hasFieldErrors) {
    const fieldMessages = Object.entries(parsed.fieldErrors)
      .map(([field, msg]: [string, string]) => {
        const label = field
          .replaceAll('_', ' ')
          .replace(/\b\w/g, l => l.toUpperCase());
        return `${label}: ${msg}`;
      })
      .join('\n');
    showToast('error', fieldMessages);
  }

  if (!hasNonField && !hasFieldErrors) {
    const message =
      parsed.message !== 'An unexpected error occurred' &&
      parsed.message !== 'Validation error occurred'
        ? parsed.message
        : fallbackMessage;
    showToast('error', message);
  }

  onError?.(error, hasFieldErrors ? parsed.fieldErrors : undefined);
}
