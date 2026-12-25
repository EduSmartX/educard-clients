/**
 * Profile Mutations
 * React Query mutation hooks for profile updates
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  changePassword,
  deleteMyProfilePhoto,
  requestProfileSyncOtp,
  sendOTP,
  updateEmail,
  updatePhone,
  updateProfile,
  uploadMyProfilePhoto,
  verifyProfileSync,
} from '../api/profile-api';
import { wasErrorToasted } from '@/lib/api';
import { authApi } from '@/lib/api/auth-api';
import { endSessionEverywhere } from '@/lib/session-end';
import { ErrorMessages, QUERY_KEYS, SessionSecurityText, SuccessMessages } from '@/constants';
import { getErrorMessage } from '@/lib/utils/error-handler';
import { updateSessionUser } from '@/lib/auth-session';
import type {
  ChangePasswordPayload,
  SendOTPPayload,
  UpdateEmailPayload,
  UpdatePhonePayload,
  UpdateProfilePayload,
  VerifyProfileSyncPayload,
} from '../types/profile.types';

/**
 * Hook to update profile information (including address)
 */
export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateProfilePayload) => updateProfile(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.profile.me });
      toast.success(SuccessMessages.PROFILE.UPDATED);
    },
    onError: (error: Error) => {
      toast.error(getErrorMessage(error, ErrorMessages.PROFILE.UPDATE_FAILED));
    },
  });
}

/**
 * Hook to change password. The backend then signs the user out on every device, this
 * browser included, so every tab goes to the login page with a notice.
 */
export function useChangePassword() {
  return useMutation({
    mutationFn: (payload: ChangePasswordPayload) => changePassword(payload),
    onSuccess: () => {
      endSessionEverywhere(SessionSecurityText.PASSWORD_CHANGED);
    },
    onError: (error: Error) => {
      toast.error(getErrorMessage(error, ErrorMessages.PROFILE.CHANGE_PASSWORD_FAILED));
    },
  });
}

/**
 * Hook to log out of all devices (every browser, app and device, this one included).
 */
export function useLogoutAllDevices() {
  return useMutation({
    mutationFn: () => authApi.logoutAllDevices(),
    onSuccess: () => {
      endSessionEverywhere(SessionSecurityText.SUCCESS);
    },
    onError: (error: Error) => {
      if (!wasErrorToasted(error)) {
        toast.error(getErrorMessage(error, SessionSecurityText.FAILED));
      }
    },
  });
}

/**
 * Hook to send OTP
 */
export function useSendOTP() {
  return useMutation({
    mutationFn: (payload: SendOTPPayload) => sendOTP(payload),
    onSuccess: (data) => {
      toast.success(data.data?.message || SuccessMessages.PROFILE.OTP_SENT);
    },
    onError: (error: Error) => {
      if (!wasErrorToasted(error)) {
        toast.error(getErrorMessage(error, ErrorMessages.PROFILE.SEND_OTP_FAILED));
      }
    },
  });
}

/**
 * Hook to update email with OTP
 */
export function useUpdateEmail() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateEmailPayload) => updateEmail(payload),
    onSuccess: (response) => {
      updateSessionUser(response.data ?? {});
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.profile.me });
      toast.success(SuccessMessages.PROFILE.EMAIL_UPDATED);
    },
    onError: (error: Error) => {
      if (!wasErrorToasted(error)) {
        toast.error(getErrorMessage(error, ErrorMessages.PROFILE.UPDATE_EMAIL_FAILED));
      }
    },
  });
}

/**
 * Hook to update phone with OTP
 */
export function useUpdatePhone() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdatePhonePayload) => updatePhone(payload),
    onSuccess: (response) => {
      updateSessionUser(response.data ?? {});
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.profile.me });
      toast.success(SuccessMessages.PROFILE.PHONE_UPDATED);
    },
    onError: (error: Error) => {
      if (!wasErrorToasted(error)) {
        toast.error(getErrorMessage(error, ErrorMessages.PROFILE.UPDATE_PHONE_FAILED));
      }
    },
  });
}

/**
 * Hook to request a profile-sync OTP (sent to the student's own login email)
 */
export function useRequestProfileSyncOtp() {
  return useMutation({
    mutationFn: () => requestProfileSyncOtp(),
    onSuccess: (data) => {
      toast.success(data.message || SuccessMessages.PROFILE.SYNC_OTP_SENT);
    },
    onError: (error: Error) => {
      if (!wasErrorToasted(error)) {
        toast.error(getErrorMessage(error, ErrorMessages.PROFILE.REQUEST_SYNC_OTP_FAILED));
      }
    },
  });
}

/**
 * Hook to verify the profile-sync OTP and link accounts sharing this email
 */
export function useVerifyProfileSync() {
  return useMutation({
    mutationFn: (payload: VerifyProfileSyncPayload) => verifyProfileSync(payload),
    onSuccess: (data) => {
      // A new password was set: the backend ended every session, this one included.
      if (data.signed_out) {
        endSessionEverywhere(SessionSecurityText.PROFILE_SYNC_PASSWORD_CHANGED);
      }
    },
    onError: (error: Error) => {
      if (!wasErrorToasted(error)) {
        toast.error(getErrorMessage(error, ErrorMessages.PROFILE.SYNC_PROFILES_FAILED));
      }
    },
  });
}

// Deprecated - kept for backwards compatibility
export const useUpdateAddress = useUpdateProfile;

// Profile Photo Mutations

/**
 * Hook to upload own profile photo
 */
export function useUploadProfilePhoto() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => uploadMyProfilePhoto(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.profile.photo });
      toast.success(SuccessMessages.PROFILE.PHOTO_UPLOADED);
    },
    onError: (error: Error) => {
      toast.error(getErrorMessage(error, ErrorMessages.PROFILE.PHOTO_UPLOAD_FAILED));
    },
  });
}

/**
 * Hook to delete own profile photo
 */
export function useDeleteProfilePhoto() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => deleteMyProfilePhoto(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.profile.photo });
      toast.success(SuccessMessages.PROFILE.PHOTO_DELETED);
    },
    onError: (error: Error) => {
      toast.error(getErrorMessage(error, ErrorMessages.PROFILE.PHOTO_DELETE_FAILED));
    },
  });
}
