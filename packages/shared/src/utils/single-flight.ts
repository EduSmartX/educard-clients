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
