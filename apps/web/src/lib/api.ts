import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { toast } from 'sonner';
import {
  API_ENDPOINTS,
  codeLockIdentifier,
  emitCodeLock,
  isApiRequest,
  isPasswordChangeRequired,
  isSessionRefused,
  readCodeLock,
  SEARCH_UNAVAILABLE_STATUS,
  singleFlight,
} from '@educard/shared';
import { API_BASE_URL, ErrorMessages, SessionSecurityText } from '@/constants';
import { endSessionEverywhere } from '@/lib/session-end';
import { tokenManager } from '@/lib/token-manager';
import { getSessionUser, updateSessionUser } from '@/lib/auth-session';

const REFRESH_TIMEOUT_MS = 30000;

/**
 * Get a new access token from the HttpOnly refresh cookie and keep it in memory.
 *
 * Single flight: requests that fail with 401 together, and the page-load refresh, share
 * one call instead of each sending their own.
 */
export const refreshAccessToken = singleFlight(async (): Promise<string> => {
  const response = await axios.post<{ access: string }>(
    `${API_BASE_URL}${API_ENDPOINTS.AUTH.TOKEN_REFRESH}`,
    {},
    { withCredentials: true, timeout: REFRESH_TIMEOUT_MS }
  );
  tokenManager.setAccessToken(response.data.access);
  return response.data.access;
});

// Ends the session once however many requests saw the refresh fail.
const endExpiredSession = singleFlight(() => {
  endSessionEverywhere(SessionSecurityText.SESSION_ENDED);
  return Promise.resolve();
});

export const SWITCH_PROFILE_URL = '/auth/switch-profile/';

let isSwitchingProfile = false;

/**
 * Run the switch-profile request. Switching can end the old login, so the page's other
 * requests may get a 401 meanwhile. They must not try a refresh with the old login: it
 * would be refused and sign out the new one. The page reloads after a switch anyway.
 * The switch request itself may still refresh an expired token.
 */
export async function duringProfileSwitch<T>(request: () => Promise<T>): Promise<T> {
  isSwitchingProfile = true;
  try {
    return await request();
  } finally {
    isSwitchingProfile = false;
  }
}

interface ApiErrorResponse {
  success?: boolean;
  message?: string;
  detail?: string;
  non_field_errors?: string[];
  errors?: Array<{ email: string; error: string }> | Record<string, string | string[]>;
  data?: unknown;
  code?: number;
  [key: string]: unknown;
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 90000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - Add auth token from memory. Only the backend gets the token, never
// another site named by a full URL.
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = tokenManager.getAccessToken();
    if (token && config.headers && isApiRequest(config.url, API_BASE_URL, window.location.origin)) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Response interceptor - Handle errors.
// - A 401 refreshes the token once and retries, except on login/auth endpoints, whose form
//   handles the error. A refused refresh token (expired, logged out, password changed or
//   signed out of all devices elsewhere) logs out every tab and says why on the login page;
//   a timeout, lost signal or server error keeps the session: it says so and lets the user
//   retry, without losing what is on screen.
// - A request the app cancelled itself (React Query dropping a stale query, a newer search)
//   is no failure: the caller is told, but no toast shows.
// - A temporary password not yet changed makes ProtectedLayout open the change-password page.
// - Too many wrong codes: CodeLockDialog shows the lock instead of a toast.
type RetriableRequest = InternalAxiosRequestConfig & { _retry?: boolean };

/** Refresh the token once and resend; only a failed refresh is handled here, not the resend. */
async function retryWithFreshToken(originalRequest: RetriableRequest) {
  originalRequest._retry = true;
  let access: Awaited<ReturnType<typeof refreshAccessToken>>;
  try {
    access = await refreshAccessToken();
  } catch (refreshError) {
    if (isSessionRefused(refreshError)) {
      void endExpiredSession();
    } else if (axios.isAxiosError(refreshError)) {
      handleApiError(refreshError);
    }
    throw refreshError;
  }
  if (originalRequest.headers) {
    originalRequest.headers.Authorization = `Bearer ${access}`;
  }
  return apiClient(originalRequest);
}

/** True when the error is a cancel, a pending password change or a code lock: no toast. */
function isHandledWithoutToast(error: AxiosError, originalRequest?: RetriableRequest): boolean {
  if (axios.isCancel(error)) {
    return true;
  }
  if (isPasswordChangeRequired(error.response?.status, error.response?.data)) {
    if (!getSessionUser()?.force_password_reset) {
      updateSessionUser({ force_password_reset: true });
    }
    toastedErrors.add(error);
    return true;
  }
  const codeLock = readCodeLock(error.response?.status, error.response?.data);
  if (codeLock) {
    const fromBody = codeLockIdentifier(codeLock.lock, originalRequest?.data);
    const username = getSessionUser()?.username;
    emitCodeLock({
      ...codeLock,
      identifier: fromBody.username || fromBody.email ? fromBody : { username },
    });
    toastedErrors.add(error);
    return true;
  }
  return false;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetriableRequest | undefined;

    const isAuthEndpoint =
      originalRequest?.url?.includes('/auth/login') ||
      originalRequest?.url?.includes('/auth/register') ||
      originalRequest?.url?.includes('/auth/otp/');

    if (
      error.response?.status === 401 &&
      isSwitchingProfile &&
      originalRequest?.url !== SWITCH_PROFILE_URL
    ) {
      throw error;
    }

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthEndpoint
    ) {
      return await retryWithFreshToken(originalRequest);
    }

    if (isHandledWithoutToast(error, originalRequest)) {
      throw error;
    }

    handleApiError(error);
    throw error;
  }
);

const SEARCH_ENDPOINTS = [API_ENDPOINTS.SEARCH.SCHOOL, API_ENDPOINTS.SEARCH.PLATFORM];

/** Whether a request went to a global search endpoint. */
function isSearchRequest(url: string | undefined): boolean {
  return !!url && SEARCH_ENDPOINTS.some((endpoint) => url.includes(endpoint));
}

/**
 * Determine if the error should be silently handled (no toast shown): OTP validation and
 * login errors (their forms show them), search switched off on the server (the app falls
 * back to page search), validation errors on file/image requests (they arrive as a Blob
 * the caller reads and shows), field-level validation errors (the form fields show them)
 * and standard backend error responses (mutation onError handlers show them).
 */
function shouldSkipToast(error: AxiosError): boolean {
  if (!error.response) {
    return false;
  }

  const status = error.response.status;
  const data = (error.response.data ?? {}) as ApiErrorResponse;

  if (
    error.config?.url?.includes('/otp/') &&
    status === 400 &&
    data.detail &&
    data.errors &&
    Array.isArray(data.errors)
  ) {
    return true;
  }

  if (error.config?.url?.includes('/auth/login') && status === 401) {
    return true;
  }

  if (status === SEARCH_UNAVAILABLE_STATUS && isSearchRequest(error.config?.url)) {
    return true;
  }

  if (status === 400 && typeof Blob !== 'undefined' && (data as unknown) instanceof Blob) {
    return true;
  }

  if (status === 400 && data.errors && typeof data.errors === 'object') {
    return true;
  }

  if (
    status === 400 &&
    data.success === false &&
    typeof data.message === 'string' &&
    data.message.length > 0
  ) {
    return true;
  }

  // A save (any non-GET) refused with the server's own reason: the action's error
  // handler shows it, so the user sees it once.
  const method = (error.config?.method ?? 'get').toLowerCase();
  if (
    method !== 'get' &&
    [403, 404, 409, 422].includes(status) &&
    data.success === false &&
    typeof data.message === 'string' &&
    data.message.length > 0
  ) {
    return true;
  }

  return false;
}

/**
 * Get toast message for a specific HTTP status code. A 401 gets none: the auth interceptor
 * handles it.
 */
function getToastMessageForStatus(status: number, data: ApiErrorResponse): string | null {
  switch (status) {
    case 400:
      if (data.message && typeof data.message === 'string') {
        return data.message;
      }
      if (data.detail) {
        return data.detail;
      }
      if (data.non_field_errors?.[0]) {
        return data.non_field_errors[0];
      }
      return ErrorMessages.INVALID_REQUEST;
    case 401:
      return null;
    case 403:
      return data.message || data.detail || ErrorMessages.FORBIDDEN_ACTION;
    case 404:
      return data.message || data.detail || ErrorMessages.NOT_FOUND;
    case 409:
      return data.message || data.detail || ErrorMessages.CONFLICT;
    case 422:
      return ErrorMessages.VALIDATION_ERROR;
    case 429:
      return ErrorMessages.TOO_MANY_REQUESTS;
    case 500:
      return ErrorMessages.SERVER_ERROR;
    case 503:
      return ErrorMessages.SERVICE_UNAVAILABLE;
    default:
      return data.message || data.detail || ErrorMessages.GENERIC_RETRY;
  }
}

// Errors this interceptor has already shown, so a caller's own error toast can skip them.
const toastedErrors = new WeakSet<object>();

/** True when the API interceptor already showed a toast for this error. */
export function wasErrorToasted(error: unknown): boolean {
  return typeof error === 'object' && error !== null && toastedErrors.has(error);
}

/**
 * Handle API errors and show toast notifications
 */
function handleApiError(error: AxiosError): void {
  let message: string | null;
  if (error.response) {
    if (shouldSkipToast(error)) {
      return;
    }
    message = getToastMessageForStatus(
      error.response.status,
      (error.response.data ?? {}) as ApiErrorResponse
    );
  } else if (error.request) {
    message = ErrorMessages.NO_SERVER_RESPONSE;
  } else {
    message = ErrorMessages.GENERIC_RETRY;
  }
  if (message) {
    toast.error(message);
    toastedErrors.add(error);
  }
}

/**
 * Parse error response (Django REST Framework format) to get field-specific errors
 */
export function parseApiErrors(error: AxiosError): Record<string, string> {
  const errors: Record<string, string> = {};

  if (error.response?.data) {
    const data = error.response.data as ApiErrorResponse;

    Object.keys(data).forEach((key) => {
      const value = data[key];
      if (Array.isArray(value)) {
        errors[key] = value[0];
      } else if (typeof value === 'string') {
        errors[key] = value;
      }
    });
  }

  return errors;
}

/**
 * Parse OTP validation errors from backend
 * Handles the specific format: { detail: string, errors: Array<{ email: string, error: string }> }
 */
export interface OtpValidationError {
  email: string;
  error: string;
}

export function parseOtpErrors(error: AxiosError): {
  detail: string | null;
  errors: OtpValidationError[];
} {
  if (error.response?.data) {
    const data = error.response.data as ApiErrorResponse;

    if (data.detail && data.errors && Array.isArray(data.errors)) {
      return {
        detail: data.detail,
        errors: data.errors as OtpValidationError[], // NOSONAR
      };
    }
  }

  return {
    detail: null,
    errors: [],
  };
}

/**
 * Check if error is a network error
 */
export function isNetworkError(error: AxiosError): boolean {
  return !error.response && Boolean(error.request);
}

/**
 * Check if error is a server error (5xx)
 */
export function isServerError(error: AxiosError): boolean {
  return Boolean(error.response && error.response.status >= 500);
}

/**
 * Check if error is a client error (4xx)
 */
export function isClientError(error: AxiosError): boolean {
  return Boolean(error.response && error.response.status >= 400 && error.response.status < 500);
}

export default apiClient;
