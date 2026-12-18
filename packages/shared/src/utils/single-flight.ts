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
