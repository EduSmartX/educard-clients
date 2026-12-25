/**
 * Authentication API endpoints
 */

import {
  API_ENDPOINTS,
  buildEncryptedLoginRequest,
  ENCRYPTED_PASSWORD_PURPOSE,
} from '@educard/shared';
import axios from 'axios';

import { STORAGE_KEYS } from '@/constants';
import { API_CONFIG } from '@/constants/config';
import { withEncryptedPasswords } from '@/lib/encrypted-passwords';
import { nativeLoginEncryptor } from '@/lib/login-encryptor';
import { clearQueryCache } from '@/lib/query-client';
import * as SecureStore from '@/lib/secure-store';
import type {
  AuthTokens,
  LoginCredentials,
  User,
  SignupData,
  ForgotPasswordData,
} from '@/types/user';

import apiClient, { duringProfileSwitch, SWITCH_PROFILE_URL } from './client';

// Auth response structure from backend
interface AuthResponse {
  message: string;
  tokens: {
    access: string;
    refresh: string;
  };
  user: User;
  organization?: {
    public_id: string;
    name: string;
    is_approved: boolean;
    is_rejected: boolean;
    is_verified: boolean;
  };
}

/**
 * A single active student profile that shares the current login email.
 * Used by the multi-profile (sibling) login/switch flow. `unavailable_reason` is empty
 * when the profile can be opened; with `requires_password`, switching to it needs that
 * student's own password.
 */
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

// Backend returns this instead of tokens when the login email is shared by 2+ students.
interface ProfileSelectionResponse {
  requires_profile_selection: true;
  selection_token: string;
  profiles: ProfileSummary[];
}

/**
 * Result of a login attempt: either a completed session or a request to pick
 * one of several student profiles that share the same login email.
 */
export type LoginResult =
  | { requiresProfileSelection: false; user: User; tokens: AuthTokens }
  | {
      requiresProfileSelection: true;
      selectionToken: string;
      profiles: ProfileSummary[];
    };

/** Persist tokens + user from a successful auth response to secure storage. */
async function persistAuth(user: User, tokens: AuthTokens): Promise<void> {
  await SecureStore.setItemAsync(STORAGE_KEYS.ACCESS_TOKEN, tokens.access);
  await SecureStore.setItemAsync(STORAGE_KEYS.REFRESH_TOKEN, tokens.refresh);
  await SecureStore.setItemAsync(STORAGE_KEYS.USER_DATA, JSON.stringify(user));
}

// The backend returns `organization` beside `user`, not nested inside it.
function withOrganization(
  user: User,
  organization?: AuthResponse['organization'],
): User {
  if (!organization) return user;
  return {
    ...user,
    organization: {
      id: organization.public_id,
      name: organization.name,
      code: '',
    },
  };
}

/**
 * Login user with email and password.
 *
 * When the login email is shared by 2+ active student accounts, the backend
 * returns a profile-selection payload (no tokens) - the caller must then
 * complete login via `selectProfile()`.
 */
export async function login(
  credentials: LoginCredentials,
): Promise<LoginResult> {
  // Only {kid, encrypted_credentials} goes on the wire (see lib/login-encryptor.ts).
  const body = await buildEncryptedLoginRequest(
    apiClient,
    credentials,
    nativeLoginEncryptor,
  );
  const response = await apiClient.post<
    AuthResponse | ProfileSelectionResponse
  >('/auth/login/', body);

  if (
    'requires_profile_selection' in response.data &&
    response.data.requires_profile_selection
  ) {
    return {
      requiresProfileSelection: true,
      selectionToken: response.data.selection_token,
      profiles: response.data.profiles,
    };
  }

  const { user, tokens, organization } = response.data as AuthResponse;

  if (!tokens?.access || !tokens?.refresh) {
    throw new Error('No refresh token');
  }

  const fullUser = withOrganization(user, organization);
  await persistAuth(fullUser, tokens);

  return { requiresProfileSelection: false, user: fullUser, tokens };
}

/**
 * Complete login by selecting one of the profiles returned by `login()` for a
 * shared login email. No password required.
 */
export async function selectProfile(data: {
  selection_token: string;
  user_public_id: string;
}): Promise<{ user: User; tokens: AuthTokens }> {
  const response = await apiClient.post<AuthResponse>(
    '/auth/select-profile/',
    data,
  );
  const { user, tokens, organization } = response.data;

  if (!tokens?.access || !tokens?.refresh) {
    throw new Error('No refresh token');
  }

  const fullUser = withOrganization(user, organization);
  await persistAuth(fullUser, tokens);
  return { user: fullUser, tokens };
}

/**
 * Switch the current authenticated student session to another active student
 * profile that shares the same login email.
 *
 * `password` is the other student's, needed when the profile has `requires_password`. It
 * is sent encrypted, and the backend then ends the login being left on this device.
 */
export async function switchProfile(data: {
  user_public_id: string;
  password?: string;
}): Promise<{ user: User; tokens: AuthTokens }> {
  const body = data.password
    ? await withEncryptedPasswords(
        ENCRYPTED_PASSWORD_PURPOSE.SWITCH_PROFILE,
        data,
      )
    : data;

  return duringProfileSwitch(async () => {
    const response = await apiClient.post<AuthResponse>(
      SWITCH_PROFILE_URL,
      body,
    );
    const { user, tokens, organization } = response.data;

    if (!tokens?.access || !tokens?.refresh) {
      throw new Error('No refresh token');
    }

    const fullUser = withOrganization(user, organization);
    await persistAuth(fullUser, tokens);
    return { user: fullUser, tokens };
  });
}

/**
 * List active student profiles linked to the current student's login email,
 * for the "switch profile" picker.
 */
export async function getLinkedProfiles(): Promise<ProfileSummary[]> {
  const response = await apiClient.get<{
    data?: { profiles?: ProfileSummary[] };
  }>('/auth/linked-profiles/');
  return response.data.data?.profiles ?? [];
}

/**
 * Request an OTP (sent to the student's own login email) to link every active
 * student account that shares this email, unlocking profile switching.
 */
export async function requestProfileSyncOtp(): Promise<{
  message: string;
  expires_in_minutes: number;
}> {
  const response = await apiClient.post<{
    message: string;
    expires_in_minutes: number;
  }>('/auth/profile-sync/request-otp/', {});
  return response.data;
}

export interface ProfileSyncVerifyResult {
  message: string;
  linked_profiles_count: number;
  /** True when a new password was set: every session ended, this one included. */
  signed_out?: boolean;
}

/**
 * Verify the profile-sync OTP and link every active student account sharing
 * this email. Optionally sets one shared password for all linked profiles.
 *
 * same_password false: every profile keeps its own password, asked for on each switch.
 */
export async function verifyProfileSync(data: {
  otp: string;
  same_password: boolean;
  new_password?: string;
  confirm_password?: string;
}): Promise<ProfileSyncVerifyResult> {
  const response = await apiClient.post<ProfileSyncVerifyResult>(
    '/auth/profile-sync/verify/',
    await withEncryptedPasswords(ENCRYPTED_PASSWORD_PURPOSE.PROFILE_SYNC, data),
  );
  return response.data;
}

/**
 * Register new user
 */
export async function signup(
  data: SignupData,
): Promise<{ user: User; tokens: AuthTokens }> {
  const response = await apiClient.post<AuthResponse>('/auth/register/', data);

  const { user, tokens } = response.data;

  if (!tokens?.access || !tokens?.refresh) {
    throw new Error('Registration successful but no tokens returned');
  }

  await SecureStore.setItemAsync(STORAGE_KEYS.ACCESS_TOKEN, tokens.access);
  await SecureStore.setItemAsync(STORAGE_KEYS.REFRESH_TOKEN, tokens.refresh);
  await SecureStore.setItemAsync(STORAGE_KEYS.USER_DATA, JSON.stringify(user));

  return { user, tokens };
}

/**
 * Request password reset OTP (forgot password flow)
 */
export async function forgotPassword(
  data: ForgotPasswordData,
): Promise<{ message: string; expires_in_minutes: number }> {
  const response = await apiClient.post<{
    message: string;
    expires_in_minutes: number;
  }>('/auth/password-reset-request/', data);
  return response.data;
}

/**
 * Logout user.
 *
 * The tokens are read, removed from the device, and only then is the server told, with the
 * saved copies and outside the shared client. So closing the app during the call cannot
 * bring the session back, and a login made meanwhile keeps its own tokens. An expired access
 * token is renewed once with the saved refresh token so the server can still revoke it.
 * Skipped when the backend already ended the session (password changed, or "log out of
 * all devices").
 */
export async function logout({
  notifyServer = true,
}: { notifyServer?: boolean } = {}): Promise<void> {
  const [access, refresh] = await Promise.all([
    SecureStore.getItemAsync(STORAGE_KEYS.ACCESS_TOKEN),
    SecureStore.getItemAsync(STORAGE_KEYS.REFRESH_TOKEN),
  ]);
  await SecureStore.deleteItemAsync(STORAGE_KEYS.ACCESS_TOKEN);
  await SecureStore.deleteItemAsync(STORAGE_KEYS.REFRESH_TOKEN);
  await SecureStore.deleteItemAsync(STORAGE_KEYS.USER_DATA);
  clearQueryCache();

  if (!notifyServer || !refresh) {
    return;
  }
  const options = (token: string) => ({
    headers: { Authorization: `Bearer ${token}` },
    timeout: API_CONFIG.TIMEOUT,
  });
  const revoke = (token: string) =>
    axios.post(
      `${API_CONFIG.BASE_URL}${API_ENDPOINTS.AUTH.LOGOUT}`,
      { refresh },
      options(token),
    );
  const renewAndRevoke = async () => {
    const { data } = await axios.post<{ access: string }>(
      `${API_CONFIG.BASE_URL}${API_ENDPOINTS.AUTH.TOKEN_REFRESH}`,
      { refresh },
      { timeout: API_CONFIG.TIMEOUT },
    );
    await revoke(data.access);
  };
  try {
    if (!access) {
      await renewAndRevoke();
      return;
    }
    try {
      await revoke(access);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        await renewAndRevoke();
      }
    }
  } catch {
    // The session is already gone on this device; the server copy expires by itself.
  }
}

/**
 * Log out of all devices: the backend ends every session of this user (every phone,
 * tablet, browser and Chrome profile, this one included). Then log out locally.
 */
export async function logoutAllDevices(): Promise<{ message: string }> {
  const response = await apiClient.post<{ message: string }>(
    '/auth/logout-all/',
    {},
  );
  return response.data;
}

/**
 * Get current user profile
 */
export async function getCurrentUser(): Promise<User> {
  const response = await apiClient.get<{ data: User }>('/auth/me/');
  return response.data.data;
}

/**
 * Refresh access token
 */
export async function refreshToken(): Promise<string> {
  const refresh = await SecureStore.getItemAsync(STORAGE_KEYS.REFRESH_TOKEN);

  if (!refresh) {
    throw new Error('No refresh token available');
  }

  const response = await apiClient.post<{ access: string }>(
    '/auth/token/refresh/',
    {
      refresh,
    },
  );

  const { access } = response.data;
  await SecureStore.setItemAsync(STORAGE_KEYS.ACCESS_TOKEN, access);

  return access;
}

/**
 * Check if user is authenticated
 */
export async function checkAuth(): Promise<User | null> {
  try {
    const token = await SecureStore.getItemAsync(STORAGE_KEYS.ACCESS_TOKEN);

    if (!token) {
      return null;
    }

    const storedUser = await SecureStore.getItemAsync(STORAGE_KEYS.USER_DATA);
    if (storedUser) {
      return JSON.parse(storedUser) as User;
    }

    return await getCurrentUser();
  } catch {
    return null;
  }
}

function resetAccountField(identifier: string) {
  return identifier.includes('@')
    ? { email: identifier }
    : { username: identifier };
}

/**
 * Request password reset OTP, by email or username
 */
export async function requestPasswordResetOtp(
  identifier: string,
  channel: 'email' | 'sms' | 'both' = 'email',
): Promise<{ message: string; expires_in_minutes: number }> {
  const response = await apiClient.post<{
    message: string;
    expires_in_minutes: number;
  }>('/auth/password-reset-request/', {
    ...resetAccountField(identifier),
    channel,
  });
  return response.data;
}

/**
 * Verify OTP and reset password, for the email or username it was requested with
 */
export async function verifyPasswordResetOtp({
  identifier,
  ...data
}: {
  identifier: string;
  otp: string;
  new_password: string;
  confirm_password: string;
}): Promise<{ message: string }> {
  // The OTP and new password travel encrypted (lib/encrypted-passwords.ts).
  const response = await apiClient.post<{ message: string }>(
    '/auth/password-reset-verify/',
    await withEncryptedPasswords(ENCRYPTED_PASSWORD_PURPOSE.PASSWORD_RESET, {
      ...resetAccountField(identifier),
      ...data,
    }),
  );
  return response.data;
}

/**
 * Change password for authenticated user
 */
export async function changePassword(data: {
  old_password: string;
  new_password: string;
  confirm_password: string;
}): Promise<{ message: string }> {
  const response = await apiClient.post<{ message: string }>(
    '/auth/change-password/',
    await withEncryptedPasswords(
      ENCRYPTED_PASSWORD_PURPOSE.CHANGE_PASSWORD,
      data,
    ),
  );
  return response.data;
}

/**
 * Send OTP for email or phone verification
 */
export async function sendOtp(data: {
  purpose: 'EMAIL_VERIFICATION' | 'PHONE_VERIFICATION';
  email?: string;
  phone?: string;
}): Promise<{ message: string; expires_in_minutes: number }> {
  const response = await apiClient.post<{
    success: boolean;
    message: string;
    data: { expires_in_minutes: number };
  }>('/users/send-otp/', data);
  return {
    message: response.data.message,
    expires_in_minutes: response.data.data.expires_in_minutes,
  };
}

/**
 * Update email with OTP verification
 */
export async function updateEmail(data: {
  new_email: string;
  otp: string;
}): Promise<{ message: string; email: string }> {
  const response = await apiClient.post<{
    success: boolean;
    message: string;
    data: { email: string };
  }>('/users/update-email/', data);
  return { message: response.data.message, email: response.data.data.email };
}

/**
 * Update phone with OTP verification
 */
export async function updatePhone(data: {
  new_phone: string;
  otp: string;
}): Promise<{ message: string; phone: string }> {
  const response = await apiClient.post<{
    success: boolean;
    message: string;
    data: { phone: string };
  }>('/users/update-phone/', data);
  return { message: response.data.message, phone: response.data.data.phone };
}

// Export all auth functions as authApi object for convenience
export const authApi = {
  login,
  signup,
  logout,
  logoutAllDevices,
  forgotPassword,
  getCurrentUser,
  checkAuth,
  requestPasswordResetOtp,
  verifyPasswordResetOtp,
  changePassword,
  sendOtp,
  updateEmail,
  updatePhone,
  selectProfile,
  switchProfile,
  getLinkedProfiles,
  requestProfileSyncOtp,
  verifyProfileSync,
};
