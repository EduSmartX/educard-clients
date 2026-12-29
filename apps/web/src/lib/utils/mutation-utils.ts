/**
 * Shared Mutation Utilities
 * Reusable types and error handlers for React Query mutations
 */

import { toast } from 'sonner';
import { getErrorMessage, getFieldErrors, isDeletedDuplicateError } from './error-handler';
import { ToastTitles } from '@/constants';
import { wasErrorToasted } from '@/lib/api';

/** Generic field errors — each module can extend this */
export type FieldErrors = Record<string, string | undefined>;

/** Standard mutation options passed to CRUD hooks */
export interface MutationOptions<TFieldErrors extends FieldErrors = FieldErrors> {
  onSuccess?: () => void;
  onError?: (error: Error, fieldErrors?: TFieldErrors) => void;
}

/** A failed action's toast with the server's reason, unless the API interceptor showed it. */
export function showErrorToast(error: unknown, fallbackMessage: string): void {
  if (!wasErrorToasted(error)) {
    toast.error(getErrorMessage(error, fallbackMessage));
  }
}

/**
 * Centralized mutation error handler: every failed action shows the server's reason once.
 * Field errors are shown in the toast too (as on mobile), as well as handed to `onError`
 * for the form to mark its fields, so an error for a field the form has no slot for is
 * never lost. Skipped only for deleted duplicates (the reactivation dialog explains) and
 * errors the API interceptor has already shown.
 */
export function handleMutationError<TFieldErrors extends FieldErrors = FieldErrors>(
  error: Error,
  fallbackMessage: string,
  onError?: (error: Error, fieldErrors?: TFieldErrors) => void
): void {
  const fieldErrors = getFieldErrors(error) as TFieldErrors | undefined;

  if (!isDeletedDuplicateError(error) && !wasErrorToasted(error)) {
    toast.error(ToastTitles.ERROR, {
      description: getErrorMessage(error, fallbackMessage),
      duration: 6000,
    });
  }

  onError?.(error, fieldErrors);
}
