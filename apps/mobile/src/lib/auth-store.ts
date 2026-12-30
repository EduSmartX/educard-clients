/**
 * Authentication store using Zustand
 */

import { create } from 'zustand';

import {
  login as apiLogin,
  logout as apiLogout,
  signup as apiSignup,
  selectProfile as apiSelectProfile,
  switchProfile as apiSwitchProfile,
  checkAuth,
  type LoginResult,
} from '@/api/auth';
import { connectSession } from '@/api/client';
import { getUserProfile } from '@/api/profile';
import { STORAGE_KEYS } from '@/constants';
import { stopPush } from '@/features/notifications/push/push-service';
import { clearRecentSearches } from '@/features/search/recent-searches';
import { clearScreenFilters } from '@/hooks/screen-filter-store';
import { clearDownloadCache } from '@/lib/download-cache';
import { clearQueryCache } from '@/lib/query-client';
import * as SecureStore from '@/lib/secure-store';
import type {
  User,
  LoginCredentials,
  SignupData,
  AuthTokens,
} from '@/types/user';

interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;
}

interface AuthActions {
  initialize: () => Promise<void>;
  login: (credentials: LoginCredentials) => Promise<LoginResult>;
  selectProfile: (
    selectionToken: string,
    userPublicId: string,
  ) => Promise<void>;
  switchProfile: (userPublicId: string, password?: string) => Promise<void>;
  signup: (data: SignupData) => Promise<void>;
  /** notifyServer: false when the backend already ended the session. */
  logout: (options?: { notifyServer?: boolean }) => Promise<void>;
  setUser: (user: User | null) => void;
  clearError: () => void;
}

type AuthStore = AuthState & AuthActions;

export const useAuthStore = create<AuthStore>((set, _get) => ({
  // Initial state
  user: null,
  tokens: null,
  isAuthenticated: false,
  isLoading: false,
  isInitialized: false,
  error: null,

  // Restore the stored session, then refresh the profile best-effort so a stale
  // verification banner self-heals (not while the temporary password must be changed: the
  // API refuses it then).
  initialize: async () => {
    try {
      set({ isLoading: true, error: null });

      const user = await checkAuth();
      const accessToken = await SecureStore.getItemAsync(
        STORAGE_KEYS.ACCESS_TOKEN,
      );
      const refreshToken = await SecureStore.getItemAsync(
        STORAGE_KEYS.REFRESH_TOKEN,
      );

      if (user && accessToken && refreshToken) {
        set({
          user,
          tokens: { access: accessToken, refresh: refreshToken },
          isAuthenticated: true,
          isLoading: false,
          isInitialized: true,
        });

        if (user.force_password_reset) {
          return;
        }
        getUserProfile()
          .then(profile => {
            set(state =>
              state.user
                ? {
                    user: {
                      ...state.user,
                      email: profile.email,
                      phone: profile.phone ?? state.user.phone,
                      is_email_verified: profile.is_email_verified,
                      is_mobile_verified: profile.is_mobile_verified,
                    },
                  }
                : {},
            );
          })
          .catch(() => {
            // Keep the cached user if the refresh fails.
          });
      } else {
        set({
          user: null,
          tokens: null,
          isAuthenticated: false,
          isLoading: false,
          isInitialized: true,
        });
      }
    } catch (error) {
      set({
        user: null,
        tokens: null,
        isAuthenticated: false,
        isLoading: false,
        isInitialized: true,
        error: error instanceof Error ? error.message : 'Failed to initialize',
      });
    }
  },

  // Login. A shared-email login is not authenticated yet: the caller opens the profile
  // picker. Cached data from a previous session is dropped before the new user loads.
  login: async (credentials: LoginCredentials) => {
    try {
      set({ isLoading: true, error: null });

      const result = await apiLogin(credentials);

      if (result.requiresProfileSelection) {
        set({ isLoading: false });
        return result;
      }

      clearQueryCache();
      clearScreenFilters();

      set({
        user: result.user,
        tokens: result.tokens,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
      return result;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Login failed',
      });
      throw error;
    }
  },

  // Complete a shared-email login by picking a specific student profile; cached data from
  // a previous session is dropped before the new profile loads.
  selectProfile: async (selectionToken: string, userPublicId: string) => {
    try {
      set({ isLoading: true, error: null });

      const { user, tokens } = await apiSelectProfile({
        selection_token: selectionToken,
        user_public_id: userPublicId,
      });

      clearQueryCache();
      clearScreenFilters();

      set({
        user,
        tokens,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      set({
        isLoading: false,
        error:
          error instanceof Error ? error.message : 'Unable to select profile',
      });
      throw error;
    }
  },

  // Switch an authenticated student session to another linked profile; cached data is
  // reset so the new profile starts clean (as web's full reload does).
  switchProfile: async (userPublicId: string, password?: string) => {
    const { user, tokens } = await apiSwitchProfile({
      user_public_id: userPublicId,
      password,
    });

    clearQueryCache();
    clearScreenFilters();

    set({
      user,
      tokens,
      isAuthenticated: true,
      error: null,
    });
  },

  // Signup
  signup: async (data: SignupData) => {
    try {
      set({ isLoading: true, error: null });

      const { user, tokens } = await apiSignup(data);

      set({
        user,
        tokens,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Signup failed',
      });
      throw error;
    }
  },

  // Logout: push to this phone stops first, while the session can still unregister it.
  logout: async options => {
    clearQueryCache();
    clearScreenFilters();

    set({
      user: null,
      tokens: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
    });

    try {
      if (options?.notifyServer !== false) {
        await stopPush();
      }
      await apiLogout(options);
    } catch {
      // Ignore logout API errors - local state is already cleared
    }
  },

  setUser: (user: User | null) => {
    set({ user, isAuthenticated: !!user });
  },

  clearError: () => {
    set({ error: null });
  },
}));

connectSession({
  isSignedIn: () => useAuthStore.getState().isAuthenticated,
  currentUser: () => useAuthStore.getState().user,
  markPasswordChangeRequired: () => {
    const { user, setUser } = useAuthStore.getState();
    if (user && !user.force_password_reset) {
      setUser({ ...user, force_password_reset: true });
    }
  },
  clearSession: () =>
    useAuthStore.setState({
      user: null,
      tokens: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
    }),
});

// Selectors
export const selectUser = (state: AuthStore) => state.user;
export const selectIsAuthenticated = (state: AuthStore) =>
  state.isAuthenticated;
export const selectIsLoading = (state: AuthStore) => state.isLoading;
export const selectAuthError = (state: AuthStore) => state.error;

// Single source of truth for per-user cleanup: whenever the authenticated
// user's identity changes (login, logout, profile switch, signup), drop cached
// screen filters, queries, recent searches and downloaded files so nothing leaks
// across accounts.
useAuthStore.subscribe((state, prevState) => {
  const nextUserId = state.user?.public_id ?? null;
  const prevUserId = prevState.user?.public_id ?? null;
  if (nextUserId !== prevUserId) {
    clearScreenFilters();
    clearQueryCache();
    clearRecentSearches();
    void clearDownloadCache();
  }
});
