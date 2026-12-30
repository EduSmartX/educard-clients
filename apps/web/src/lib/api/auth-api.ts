import {
  API_ENDPOINTS,
  buildEncryptedLoginRequest,
  ENCRYPTED_PASSWORD_PURPOSE,
  type UserRoleValue,
} from '@educard/shared';
import api, { duringProfileSwitch, refreshAccessToken, SWITCH_PROFILE_URL } from '../api';
import { withEncryptedPasswords } from '@/lib/encrypted-passwords';
import { webLoginEncryptor } from '@/lib/login-encryptor';
import { endSessionEverywhere } from '@/lib/session-end';
import { tokenManager } from '@/lib/token-manager';
import {
  clearSession,
  getSessionUser,
  setSession,
  updateSessionUser,
  type User as SessionUser,
} from '@/lib/auth-session';

// Types
export interface LoginCredentials {
  username: string;
  password: string;
}

export interface SignupData {
  email: string;
  password: string;
  password_confirm: string;
  first_name: string;
  last_name: string;
  phone_number: string;
  date_of_birth: string;
  role: UserRoleValue;
  otp?: string; // For OTP verification
}

export interface AuthResponse {
  message: string;
  tokens: {
    access: string;
    refresh: string;
  };
  user: User;
  organization?: Organization;
}

export interface User {
  public_id: string;
  username: string;
  email: string;
  phone?: string;
  role: string;
  full_name: string;
  profile_image?: string;
  is_active?: boolean;
  is_verified?: boolean;
  is_email_verified?: boolean;
  is_mobile_verified?: boolean;
  force_password_reset?: boolean;
  // Student-specific fields
  class_name?: string;
  roll_number?: string;
  // Guardian fields (for student/parent roles)
  guardian_name?: string;
  guardian_phone?: string;
  guardian_email?: string;
  guardian_email_verified?: boolean;
  guardian_phone_verified?: boolean;
}

export interface Organization {
  public_id: string;
  name: string;
  organization_type: string;
  email: string;
  phone: string;
  website_url?: string;
  board_affiliation?: string;
  legal_entity?: string;
  logo?: string;
  is_active: boolean;
  is_verified: boolean;
  is_approved: boolean;
  is_rejected: boolean;
}

export interface PasswordResetRequest {
  email: string;
}

export interface ChangePasswordData {
  old_password: string;
  new_password: string;
  confirm_password: string;
}

export interface OTPVerificationData {
  email: string;
  otp: string;
}

export interface PasswordResetRequestData {
  username?: string;
  email?: string;
  channel?: 'email' | 'sms' | 'both';
}

export interface PasswordResetVerifyData {
  username?: string;
  email?: string;
  otp: string;
  new_password: string;
  confirm_password: string;
}

// Multi-profile student login (shared login email across student accounts).
// unavailable_reason is empty when the profile can be opened; with requires_password,
// switching to it needs that student's own password.
export interface ProfileSummary {
  public_id: string;
  full_name: string;
  class_name: string;
  roll_number: string;
  school_name: string;
  unavailable_reason: string;
  is_current?: boolean;
  requires_password?: boolean;
}

export interface ProfileSelectionResponse {
  message: string;
  requires_profile_selection: true;
  selection_token: string;
  profiles: ProfileSummary[];
  organization?: Organization;
}

export interface SelectProfileData {
  selection_token: string;
  user_public_id: string;
}

export interface SwitchProfileData {
  user_public_id: string;
  password?: string;
}

export function isProfileSelectionResponse(
  response: AuthResponse | ProfileSelectionResponse
): response is ProfileSelectionResponse {
  return 'requires_profile_selection' in response && response.requires_profile_selection === true;
}

/**
 * Keep the access token and the user/organization (lib/auth-session.ts) from a successful
 * `AuthResponse`. Shared by `login()`, `selectProfile()`, `switchProfile()`, and `signup()`
 * so the storage logic stays in one place.
 */
function persistAuthResponse(data: AuthResponse): void {
  if (!data.tokens?.access) {
    return;
  }
  tokenManager.setAccessToken(data.tokens.access);
  setSession(data.user, data.organization);
}

// API Functions
export const authApi = {
  /**
   * Login with email/username and password.
   *
   * When the login email is shared by 2+ active student accounts, the
   * backend returns a `ProfileSelectionResponse` instead of tokens - no
   * data is persisted in that case, the caller must complete login via
   * `selectProfile()`.
   */
  login: async (
    credentials: LoginCredentials
  ): Promise<AuthResponse | ProfileSelectionResponse> => {
    // Only {kid, encrypted_credentials} goes on the wire (see lib/login-encryptor.ts).
    const body = await buildEncryptedLoginRequest(api, credentials, webLoginEncryptor);
    const { data } = await api.post('/auth/login/', body);
    if (data.requires_profile_selection) {
      return data as ProfileSelectionResponse;
    }
    persistAuthResponse(data);
    return data;
  },

  /**
   * Complete login by selecting one of the profiles returned by `login()`
   * for a shared login email.
   */
  selectProfile: async (selectionData: SelectProfileData): Promise<AuthResponse> => {
    const { data } = await api.post('/auth/select-profile/', selectionData);
    persistAuthResponse(data);
    return data;
  },

  /**
   * Switch the current authenticated student session to another active
   * student profile that shares the same login email.
   *
   * With a password (sent encrypted) the backend also ends the login being left on this
   * device; the new tokens replace it here.
   */
  switchProfile: async (switchData: SwitchProfileData): Promise<AuthResponse> => {
    const body = switchData.password
      ? await withEncryptedPasswords(ENCRYPTED_PASSWORD_PURPOSE.SWITCH_PROFILE, switchData)
      : switchData;
    const { data } = await duringProfileSwitch(() => api.post(SWITCH_PROFILE_URL, body));
    persistAuthResponse(data);
    return data;
  },

  /**
   * List active student profiles linked to the current student's login
   * email, for the "switch profile" picker.
   */
  getLinkedProfiles: async (): Promise<ProfileSummary[]> => {
    const { data } = await api.get('/auth/linked-profiles/');
    return data.data?.profiles ?? [];
  },

  /**
   * Register a new user
   */
  signup: async (signupData: SignupData): Promise<AuthResponse> => {
    const { data } = await api.post('/auth/register/', signupData);
    persistAuthResponse(data);
    return data;
  },

  /**
   * Logout and invalidate tokens. Push to this browser stops first, while the session
   * can still unregister it.
   */
  logout: async (): Promise<void> => {
    try {
      await import('@/features/notifications/push/web-push')
        .then((push) => push.disableWebPush())
        .catch(() => undefined);
      await api.post('/auth/logout/', {});
    } catch {
      // Ignore logout API errors
    } finally {
      tokenManager.clear();
      clearSession();
    }
  },

  /**
   * Load the signed-in user and organization again, after a page reload.
   */
  loadSession: async (): Promise<void> => {
    const { data } = await api.get('/auth/session/');
    setSession(data.data.user, data.data.organization);
  },

  /**
   * Log out, sign out every other open tab, and open the login page with a full reload so
   * no in-memory token or cached data survives and Back cannot return to the old page.
   */
  logoutAndRedirect: async (): Promise<void> => {
    await authApi.logout();
    endSessionEverywhere();
  },

  /**
   * Log out of all devices: the backend ends every session of this user (every browser,
   * app and device, this one included). The caller then ends the local session.
   */
  logoutAllDevices: async (): Promise<{ message: string }> => {
    const { data } = await api.post(API_ENDPOINTS.AUTH.LOGOUT_ALL, {});
    return data;
  },

  /**
   * Refresh access token
   */
  refreshToken: async (): Promise<{ access: string }> => {
    // Refresh token is sent automatically via HttpOnly cookie (withCredentials)
    return { access: await refreshAccessToken() };
  },

  /**
   * Get current user profile
   */
  getCurrentUser: async (): Promise<User> => {
    const { data } = await api.get('/auth/me/');
    updateSessionUser(data);
    return data;
  },

  /**
   * Update current user profile. With a profile_image it goes as multipart/form-data, files
   * as-is (String(file) would send the text "[object File]"); otherwise as JSON.
   */
  updateProfile: async (
    // profile_image is a URL on User but a File when uploading, so replace it, not intersect.
    formData: Partial<Omit<User, 'profile_image'>> & { profile_image?: File }
  ): Promise<User> => {
    // If profile_image exists, send as multipart/form-data
    if (formData.profile_image) {
      const form = new FormData();
      Object.entries(formData).forEach(([key, value]: [string, unknown]) => {
        if (value === undefined || value === null) {
          return;
        }
        if (value instanceof File || typeof value === 'string') {
          form.append(key, value);
        } else if (typeof value === 'number' || typeof value === 'boolean') {
          form.append(key, String(value));
        } else {
          form.append(key, JSON.stringify(value));
        }
      });
      const { data } = await api.patch('/auth/me/', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateSessionUser(data);
      return data;
    }

    const { data } = await api.patch('/auth/me/', formData);
    updateSessionUser(data);
    return data;
  },

  /**
   * Request password reset email
   */
  requestPasswordReset: async (email: string): Promise<{ message: string }> => {
    const { data } = await api.post('/auth/password-reset/', { email });
    return data;
  },

  /**
   * Change password for logged-in user (passwords sent encrypted)
   */
  changePassword: async (passwordData: ChangePasswordData): Promise<{ message: string }> => {
    const { data } = await api.post(
      '/auth/change-password/',
      await withEncryptedPasswords(ENCRYPTED_PASSWORD_PURPOSE.CHANGE_PASSWORD, passwordData)
    );
    return data;
  },

  /**
   * Send OTP to email for verification
   */
  sendOTP: async (email: string): Promise<{ message: string }> => {
    const { data } = await api.post('/auth/send-otp/', { email });
    return data;
  },

  /**
   * Verify OTP
   */
  verifyOTP: async (
    otpData: OTPVerificationData
  ): Promise<{ message: string; verified: boolean }> => {
    const { data } = await api.post('/auth/verify-otp/', otpData);
    return data;
  },

  /**
   * Resend verification email
   */
  resendVerificationEmail: async (email: string): Promise<{ message: string }> => {
    const { data } = await api.post('/auth/resend-verification/', { email });
    return data;
  },

  /**
   * Verify email with token
   */
  verifyEmail: async (token: string): Promise<{ message: string }> => {
    const { data } = await api.post('/auth/verify-email/', { token });
    return data;
  },

  /**
   * Check if user is authenticated
   */
  isAuthenticated: (): boolean => {
    return tokenManager.isAuthenticated();
  },

  /**
   * Get stored user data
   */
  getStoredUser: (): SessionUser | null => {
    return getSessionUser();
  },

  /**
   * Request password reset OTP
   */
  requestPasswordResetOtp: async (
    requestData: PasswordResetRequestData
  ): Promise<{ message: string }> => {
    const { data } = await api.post('/auth/password-reset-request/', requestData);
    return data;
  },

  /**
   * Verify OTP and reset password
   */
  verifyPasswordResetOtp: async (
    verifyData: PasswordResetVerifyData
  ): Promise<{ message: string }> => {
    // The OTP and new password travel encrypted (lib/encrypted-passwords.ts).
    const { data } = await api.post(
      '/auth/password-reset-verify/',
      await withEncryptedPasswords(ENCRYPTED_PASSWORD_PURPOSE.PASSWORD_RESET, verifyData)
    );
    return data;
  },
};
