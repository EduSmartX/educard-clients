/**
 * API Client with Axios
 * Handles authentication, token refresh, and error handling
 */

import {
  API_ENDPOINTS,
  emitCodeLock,
  identifierFromBody,
  isPasswordChangeRequired,
  isSessionRefused,
  readCodeLock,
  SessionSecurityText,
  singleFlight,
} from '@educard/shared';
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { Alert } from 'react-native';

import { API_CONFIG, STORAGE_KEYS } from '@/constants/config';
import { useAuthStore } from '@/lib/auth-store';
import { clearQueryCache } from '@/lib/query-client';
import * as SecureStore from '@/lib/secure-store';
import { resetToAuth } from '@/navigation/navigation-service';

// Use shared error handler
export {
  parseApiError,
  parseError,
  getErrorMessage,
  getFieldErrors,
  isValidationError,
} from '@educard/shared';

/** Default page size for all paginated API calls */
export const DEFAULT_PAGE_SIZE = API_CONFIG.DEFAULT_PAGE_SIZE;

// Create axios instance
export const apiClient = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - Add auth token
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    try {
      // Only attach our token to backend requests — never to cross-origin URLs
      // (e.g. R2 presigned URLs reject a request that also carries a Bearer header).
      const requestUrl = config.url ?? '';
      const isAbsolute = /^https?:\/\//i.test(requestUrl);
      const apiOrigin = API_CONFIG.BASE_URL.replace(/\/api\/?$/, '');
      const targetsBackend = !isAbsolute || requestUrl.startsWith(apiOrigin);

      if (targetsBackend) {
        const token = await SecureStore.getItemAsync(STORAGE_KEYS.ACCESS_TOKEN);
        if (token && config.headers) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
    } catch {
      // Token retrieval failed - continue without auth header
    }
    return config;
  },
  (error: Error) => Promise.reject(error),
);

const SESSION_EXPIRED_MESSAGE = 'Session expired. Please login again.';
const REFRESH_TIMEOUT_MS = 30000;

/**
 * Get a new access token with the stored refresh token. Single flight: every request that
 * fails with 401 while a refresh is running waits for it and retries, instead of failing.
 * A refused refresh signs out once (and says why if the app still thought it was signed in).
 */
const refreshAccessToken = singleFlight(async (): Promise<string> => {
  const refreshToken = await SecureStore.getItemAsync(
    STORAGE_KEYS.REFRESH_TOKEN,
  );
  if (!refreshToken) {
    await forceLogout();
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }
  try {
    const response = await axios.post<{ access: string }>(
      `${API_CONFIG.BASE_URL}${API_ENDPOINTS.AUTH.TOKEN_REFRESH}`,
      { refresh: refreshToken },
      { timeout: REFRESH_TIMEOUT_MS },
    );
    await SecureStore.setItemAsync(
      STORAGE_KEYS.ACCESS_TOKEN,
      response.data.access,
    );
    return response.data.access;
  } catch (error) {
    // A timeout, lost signal or server error keeps the session: the request fails
    // with a network error the screen can show, and the user can retry.
    if (!isSessionRefused(error)) {
      throw error;
    }
    // Refresh refused: expired, or ended elsewhere (password changed, or "log out
    // of all devices"). Say why, once, if this app still thought it was signed in.
    const wasSignedIn = useAuthStore.getState().isAuthenticated;
    await forceLogout();
    if (wasSignedIn) {
      Alert.alert('Signed out', SessionSecurityText.SESSION_ENDED);
    }
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }
});

export const SWITCH_PROFILE_URL = '/auth/switch-profile/';

let isSwitchingProfile = false;

/**
 * Run a profile switch, until the new tokens are stored. Switching can end the old login,
 * so other requests may get a 401 meanwhile. They must not try a refresh with the old
 * login: it would be refused and sign the app out. Their screens refetch after the switch.
 * The switch request itself may still refresh an expired token.
 */
export async function duringProfileSwitch<T>(
  switchProfile: () => Promise<T>,
): Promise<T> {
  isSwitchingProfile = true;
  try {
    return await switchProfile();
  } finally {
    isSwitchingProfile = false;
  }
}

// Response interceptor - Handle token refresh
apiClient.interceptors.response.use(
  response => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    // Skip token refresh for auth endpoints (login, register, etc.)
    const isAuthEndpoint =
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/auth/register') ||
      originalRequest.url?.includes('/auth/token') ||
      originalRequest.url?.includes('/organizations/register') ||
      originalRequest.url?.includes('/organizations/otp');

    if (
      error.response?.status === 401 &&
      isSwitchingProfile &&
      originalRequest.url !== SWITCH_PROFILE_URL
    ) {
      throw error;
    }

    // Handle 401 - Token expired (but not for auth endpoints)
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !isAuthEndpoint
    ) {
      originalRequest._retry = true;
      const access = await refreshAccessToken();
      if (originalRequest.headers) {
        originalRequest.headers.Authorization = `Bearer ${access}`;
      }
      return apiClient(originalRequest);
    }

    // Temporary password not yet changed: RootNavigator opens the change-password screen.
    if (
      isPasswordChangeRequired(error.response?.status, error.response?.data)
    ) {
      const { user, setUser } = useAuthStore.getState();
      if (user && !user.force_password_reset) {
        setUser({ ...user, force_password_reset: true });
      }
      throw error;
    }

    // Too many wrong codes: CodeLockModal shows the lock; screens skip their own alert.
    const codeLock = readCodeLock(error.response?.status, error.response?.data);
    if (codeLock) {
      const fromBody = identifierFromBody(originalRequest?.data);
      const user = useAuthStore.getState().user as {
        username?: string;
        email?: string;
      } | null;
      emitCodeLock({
        ...codeLock,
        identifier:
          fromBody.username || fromBody.email
            ? fromBody
            : identifierFromBody({
                username: user?.username,
                email: user?.email,
              }),
      });
    }

    throw error;
  },
);

// Helper to force logout - clears tokens and auth store state
async function forceLogout(): Promise<void> {
  clearQueryCache();

  try {
    await SecureStore.deleteItemAsync(STORAGE_KEYS.ACCESS_TOKEN);
    await SecureStore.deleteItemAsync(STORAGE_KEYS.REFRESH_TOKEN);
    await SecureStore.deleteItemAsync(STORAGE_KEYS.USER_DATA);
  } catch {
    // Silent fail - best effort cleanup
  }

  // Clearing auth state makes RootNavigator switch to the Auth stack.
  useAuthStore.setState({
    user: null,
    tokens: null,
    isAuthenticated: false,
    isLoading: false,
    error: null,
  });

  resetToAuth();
}

// Helper to clear auth tokens (for external use)
export async function clearAuthTokens(): Promise<void> {
  await forceLogout();
}

export default apiClient;
