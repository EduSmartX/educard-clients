/**
 * Core Feature — API Layer
 * Master/reference data: core classes, subjects, role types, uploads
 */

import {
  API_ENDPOINTS,
  appendPhotoCrop,
  getErrorMessage,
  parsePhotoCrop,
  type PhotoCrop,
} from '@educard/shared';
import { isAxiosError } from 'axios';
import type {
  CoreClass,
  CoreSubject,
  RoleType,
  Department,
  Supervisor,
  LeaveType,
  MasterListResponse,
  ApiListResponse,
} from '@educard/shared';

import { apiClient } from '@/api/client';

// Re-export types for consumers
export type {
  CoreClass,
  CoreSubject,
  RoleType,
  Department,
  Supervisor,
  LeaveType,
};

// Helper to extract data array from response
function extractData<T>(response: MasterListResponse<T> | T[]): T[] {
  if ('data' in response && Array.isArray(response.data)) {
    return response.data;
  }
  return response as T[];
}

export async function getCoreClasses(): Promise<CoreClass[]> {
  const res = await apiClient.get<MasterListResponse<CoreClass>>(
    API_ENDPOINTS.MASTER.CLASSES.LIST,
  );
  return extractData(res.data);
}

export async function getCoreSubjects(): Promise<CoreSubject[]> {
  const res = await apiClient.get<MasterListResponse<CoreSubject>>(
    API_ENDPOINTS.MASTER.SUBJECTS.LIST,
  );
  return extractData(res.data);
}

export async function getRoleTypes(): Promise<RoleType[]> {
  const res = await apiClient.get<MasterListResponse<RoleType>>(
    API_ENDPOINTS.MASTER.ROLE_TYPES.LIST,
  );
  return extractData(res.data);
}

export async function getDepartments(): Promise<Department[]> {
  const res = await apiClient.get<MasterListResponse<Department>>(
    API_ENDPOINTS.MASTER.DEPARTMENTS.LIST,
  );
  return extractData(res.data);
}

export async function getSupervisors(): Promise<Supervisor[]> {
  const res = await apiClient.get<ApiListResponse<Supervisor>>(
    API_ENDPOINTS.USERS.SUPERVISORS,
  );
  return res.data?.data ?? [];
}

export async function getLeaveTypes(): Promise<LeaveType[]> {
  const res = await apiClient.get<MasterListResponse<LeaveType>>(
    API_ENDPOINTS.MASTER.LEAVE_TYPES.LIST,
  );
  return extractData(res.data);
}

export interface AcademicYear {
  public_id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
}

export async function getCurrentAcademicYear(): Promise<AcademicYear | null> {
  try {
    const res = await apiClient.get<{ success: boolean; data: AcademicYear }>(
      '/organization-preferences/current-academic-year/',
    );
    return res.data?.data ?? null;
  } catch {
    return null;
  }
}

interface FormDataFile {
  uri: string;
  name: string;
  type: string;
}

/** The photo (picked file uri) and, when the person cropped it, the ID card crop. */
function photoForm(uri: string, fileName: string, crop?: PhotoCrop | null) {
  const formData = new FormData();
  const fileData: FormDataFile = {
    uri,
    name: fileName || 'photo.jpg',
    type: 'image/jpeg',
  };
  formData.append('file', fileData as unknown as Blob);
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
export function validateProfilePhoto(
  uri: string,
  crop?: PhotoCrop | null,
  fileName = 'photo.jpg',
) {
  return apiClient.post(
    API_ENDPOINTS.ATTACHMENTS.VALIDATE_PHOTO,
    photoForm(uri, fileName, crop),
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    },
  );
}

/**
 * Where the crop frame should start: the server's frame around the face, if it found one,
 * and why it refused the uncropped photo (for example, two faces), if it did.
 */
export async function suggestPhotoCrop(
  uri: string,
): Promise<{ crop: PhotoCrop | null; problem: string | null }> {
  try {
    const response = await validateProfilePhoto(uri);
    return { crop: parsePhotoCrop(response.data?.data?.crop), problem: null };
  } catch (error) {
    // Only a refused photo (400) explains anything; other failures just start centred.
    const refused = isAxiosError(error) && error.response?.status === 400;
    return {
      crop: null,
      problem: refused
        ? getErrorMessage(error, 'We could not find a face to frame.')
        : null,
    };
  }
}

export function uploadProfilePhoto(
  userPublicId: string,
  uri: string,
  fileName: string,
  crop?: PhotoCrop | null,
) {
  return apiClient.post(
    API_ENDPOINTS.ATTACHMENTS.USER_PHOTO_UPLOAD(userPublicId),
    photoForm(uri, fileName, crop),
    {
      headers: { 'Content-Type': 'multipart/form-data' },
    },
  );
}
