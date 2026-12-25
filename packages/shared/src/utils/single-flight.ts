/**
 * Share one run of an async task between concurrent callers.
 *
 * While the task is pending every call gets the same promise; the next call after it
 * settles starts a fresh run. Used for token refresh: when several requests fail with 401
 * at once, one refresh runs and every request retries with its result.
 */
export function singleFlight<T>(task: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | null = null;
  return () => {
    pending ??= task().finally(() => {
      pending = null;
    });
    return pending;
  };
}

/**
 * Whether a failed token refresh means the server refused the session (401), so the app
 * must sign out. A timeout, lost signal or server error (5xx) is not a refusal: the
 * session is kept and the user can retry.
 */
export function isSessionRefused(error: unknown): boolean {
  const status = (error as { response?: { status?: number } } | null)?.response
    ?.status;
  return status === 401;
}

export const PASSWORD_CHANGE_REQUIRED_ERROR_CODE = "password_change_required";

/**
 * Whether the backend refused a request because this student or parent still has a
 * temporary password (403 password_change_required): the app shows the change-password
 * screen instead of an error.
 */
export function isPasswordChangeRequired(
  status: number | undefined,
  data: unknown,
): boolean {
  return (
    status === 403 &&
    (data as { error_code?: string } | null)?.error_code ===
      PASSWORD_CHANGE_REQUIRED_ERROR_CODE
  );
}
