/**
 * Profile API
 * API functions for profile management
 */

import { ENCRYPTED_PASSWORD_PURPOSE } from '@educard/shared';
import api from '@/lib/api';
import { API_ENDPOINTS } from '@/constants';
import { withEncryptedPasswords } from '@/lib/encrypted-passwords';
import { postProfilePhoto } from '@/lib/utils/upload-profile-photo';
import type {
  ApiResponse,
  ChangePasswordPayload,
  ProfileImage,
  ProfileSyncRequestOtpResponse,
  ProfileSyncVerifyResponse,
  SendOTPPayload,
  UpdateEmailPayload,
  UpdatePhonePayload,
  UpdateProfilePayload,
  UserProfile,
  VerifyProfileSyncPayload,
} from '../types/profile.types';

/**
 * Get current user profile
 */
export async function getUserProfile(): Promise<ApiResponse<UserProfile>> {
  const response = await api.get<ApiResponse<UserProfile>>('/users/profile/me/');
  return response.data;
}

/**
 * Get another user's profile by public ID (the server's reply body).
 */
export async function getUserProfileById<T = unknown>(userId: string): Promise<T> {
  const response = await api.get<T>(`/users/profile/${userId}/`);
  return response.data;
}

/**
 * Update user profile information (including address)
 */
export async function updateProfile(
  payload: UpdateProfilePayload
): Promise<ApiResponse<UserProfile>> {
  const response = await api.patch<ApiResponse<UserProfile>>('/users/profile/me/', payload);
  return response.data;
}

/**
 * Change password
 */
export async function changePassword(
  payload: ChangePasswordPayload
): Promise<ApiResponse<{ message: string }>> {
  const response = await api.post<ApiResponse<{ message: string }>>(
    '/auth/change-password/',
    await withEncryptedPasswords(ENCRYPTED_PASSWORD_PURPOSE.CHANGE_PASSWORD, payload)
  );
  return response.data;
}

/**
 * Send OTP for email/phone verification
 */
export async function sendOTP(
  payload: SendOTPPayload
): Promise<ApiResponse<{ message: string; expires_in_minutes: number }>> {
  const response = await api.post<ApiResponse<{ message: string; expires_in_minutes: number }>>(
    '/users/send-otp/',
    payload
  );
  return response.data;
}

/**
 * Update email with OTP verification
 */
export async function updateEmail(payload: UpdateEmailPayload): Promise<ApiResponse<UserProfile>> {
  const response = await api.post<ApiResponse<UserProfile>>('/users/update-email/', payload);
  return response.data;
}

/**
 * Update phone with OTP verification
 */
export async function updatePhone(payload: UpdatePhonePayload): Promise<ApiResponse<UserProfile>> {
  const response = await api.post<ApiResponse<UserProfile>>('/users/update-phone/', payload);
  return response.data;
}

/**
 * Request an OTP to begin syncing/linking every active student account that
 * shares the authenticated student's login email (parent-initiated).
 */
export async function requestProfileSyncOtp(): Promise<ProfileSyncRequestOtpResponse> {
  const response = await api.post<ProfileSyncRequestOtpResponse>(
    '/auth/profile-sync/request-otp/',
    {}
  );
  return response.data;
}

/**
 * Verify the profile-sync OTP and link every active student account sharing
 * this email - marks them all email-verified and syncs their password.
 */
export async function verifyProfileSync(
  payload: VerifyProfileSyncPayload
): Promise<ProfileSyncVerifyResponse> {
  const response = await api.post<ProfileSyncVerifyResponse>(
    '/auth/profile-sync/verify/',
    await withEncryptedPasswords(ENCRYPTED_PASSWORD_PURPOSE.PROFILE_SYNC, payload)
  );
  return response.data;
}

// Profile Photo APIs

/**
 * Get current user's profile photo
 */
export async function getMyProfilePhoto(): Promise<ApiResponse<ProfileImage | null>> {
  const response = await api.get<ApiResponse<ProfileImage | null>>(
    API_ENDPOINTS.ATTACHMENTS.MY_PHOTO
  );
  return response.data;
}

/**
 * Upload own profile photo (already cropped to the ID card frame)
 */
export async function uploadMyProfilePhoto(file: File): Promise<ApiResponse<ProfileImage>> {
  return postProfilePhoto<ApiResponse<ProfileImage>>(
    API_ENDPOINTS.ATTACHMENTS.MY_PHOTO_UPLOAD,
    file
  );
}

/**
 * Delete own profile photo
 */
export async function deleteMyProfilePhoto(): Promise<ApiResponse<null>> {
  const response = await api.delete<ApiResponse<null>>(API_ENDPOINTS.ATTACHMENTS.MY_PHOTO);
  return response.data;
}
