/**
 * Profile Photo Upload Utility
 *
 * Helper function to upload a profile photo for a user by their public_id.
 * Used by teacher/student forms to upload photo after entity creation.
 */

import { isAxiosError } from 'axios';
import { FULL_PHOTO_CROP, appendPhotoCrop, parsePhotoCrop, type PhotoCrop } from '@educard/shared';
import api from '@/lib/api';
import { API_ENDPOINTS } from '@/constants';
import { getErrorMessage } from '@/lib/utils/error-handler';

/**
 * The web app crops photos itself, so it sends the whole (already cropped) photo as the
 * crop: the server then only checks the face and adds the background colour.
 */
function photoForm(file: File, crop: PhotoCrop | null = FULL_PHOTO_CROP): FormData {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('image_type', 'profile_photo');
  if (crop) {
    appendPhotoCrop(formData, crop);
  }
  return formData;
}

/**
 * Ask the server whether a photo is usable for the ID card (one clear, centred face)
 * without saving it. Rejects with the server's reason, for use with getErrorMessage.
 */
export async function validateProfilePhoto(file: File): Promise<void> {
  await api.post(API_ENDPOINTS.ATTACHMENTS.VALIDATE_PHOTO, photoForm(file), {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}

export interface PhotoCropSuggestion {
  /** The passport-style frame around the face, or null to start from the centre. */
  crop: PhotoCrop | null;
  /** Why the server refused the uncropped photo (for example, two faces), if it did. */
  problem: string | null;
}

/** Where the crop frame should start: the server's frame around the face, if it found one. */
export async function suggestPhotoCrop(file: File): Promise<PhotoCropSuggestion> {
  try {
    const response = await api.post<{ data?: { crop?: unknown } }>(
      API_ENDPOINTS.ATTACHMENTS.VALIDATE_PHOTO,
      photoForm(file, null),
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return { crop: parsePhotoCrop(response.data?.data?.crop), problem: null };
  } catch (error) {
    // Only a refused photo (400) explains anything; other failures just start centred.
    const refused = isAxiosError(error) && error.response?.status === 400;
    return {
      crop: null,
      problem: refused ? getErrorMessage(error, 'We could not find a face to frame.') : null,
    };
  }
}

export async function uploadProfilePhotoForUser(userPublicId: string, file: File): Promise<void> {
  await api.post(API_ENDPOINTS.ATTACHMENTS.USER_PHOTO_UPLOAD(userPublicId), photoForm(file), {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}

/** Upload a cropped photo to any profile-photo endpoint; resolves with the response body. */
export async function postProfilePhoto<T>(url: string, file: File): Promise<T> {
  const response = await api.post<T>(url, photoForm(file), {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}
