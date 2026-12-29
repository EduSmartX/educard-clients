import { OFFLINE_ERROR_CODE } from "./error-handler";

/**
 * React Query retry rule: retry a failed read only when trying again can help, i.e. the
 * request got no answer (lost signal, timeout) or the server failed (5xx). A refusal or
 * missing record (4xx), a cancelled request, a request held back while offline (refetched
 * on reconnect instead) or an error in app code fails at once, so the server is not asked
 * twice and the user sees one error message.
 */
export function isTransientRequestError(error: unknown): boolean {
  const axiosError = error as {
    isAxiosError?: boolean;
    code?: string;
    response?: { status?: number };
  } | null;
  if (
    axiosError?.isAxiosError !== true ||
    axiosError.code === "ERR_CANCELED" ||
    axiosError.code === OFFLINE_ERROR_CODE
  ) {
    return false;
  }
  const status = axiosError.response?.status;
  return status === undefined || status >= 500;
}

/** The server refused (403) or has no such record (404): retrying will not help. */
export function isRefusedRequestError(error: unknown): boolean {
  const status = (error as { response?: { status?: number } } | null)?.response
    ?.status;
  return status === 403 || status === 404;
}

export function retryTransientErrors(maxRetries = 1) {
  return (failureCount: number, error: unknown): boolean =>
    failureCount < maxRetries && isTransientRequestError(error);
}
