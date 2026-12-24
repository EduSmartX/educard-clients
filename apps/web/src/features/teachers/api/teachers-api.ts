/**
 * Teacher API
 * All API calls for teacher CRUD operations
 */

import api from '@/lib/api';
import {
  API_CONFIG,
  ENCRYPTED_PASSWORD_PURPOSE,
  createTeachersApi,
  withWholeList,
  type ApiScope,
} from '@educard/shared';
import { withEncryptedPasswords } from '@/lib/encrypted-passwords';
import { isAdminUser } from '@/lib/utils/auth-utils';
import type {
  Teacher,
  TeacherDetail,
  CreateTeacherPayload,
  UpdateTeacherPayload,
  FetchTeachersParams,
  TeachersResponse,
  TeacherBulkUploadResponse,
  PaginatedResponse,
  ApiResponse,
} from '../types';

export const teachersApi = createTeachersApi(api);

/** Reads use the employee endpoint for non-admins; writes always use admin. */
function readScope(): ApiScope {
  return isAdminUser() ? 'admin' : 'employee';
}

/**
 * Fetch all teachers with pagination and filters
 */
export function fetchTeachers(
  params: FetchTeachersParams = {}
): Promise<PaginatedResponse<Teacher>> {
  return withWholeList(params, fetchTeachersPage);
}

async function fetchTeachersPage(params: FetchTeachersParams): Promise<PaginatedResponse<Teacher>> {
  // Deleted view requires admin endpoint (employee endpoint ignores is_deleted)
  const scope = params.is_deleted ? 'admin' : readScope();
  // By default, embed images to reduce HTTP requests (Base64 data URIs)
  const queryParams = { embed_images: true, ...params };
  const body = await teachersApi.list<TeachersResponse>(scope, queryParams);
  return {
    data: body.data,
    pagination: body.pagination!,
  };
}

/**
 * Fetch a single teacher by ID
 */
export async function fetchTeacher(publicId: string, isDeleted?: boolean): Promise<TeacherDetail> {
  // Deleted teacher detail requires admin endpoint
  const scope = isDeleted ? 'admin' : readScope();
  const params = isDeleted ? { is_deleted: 'true' } : {};

  const body = await teachersApi.get<ApiResponse<TeacherDetail>>(scope, publicId, params);

  // Ensure we return valid data or throw an error
  if (!body?.data) {
    throw new Error('Teacher data not found');
  }

  return body.data;
}

/**
 * Create a new teacher
 */
export async function createTeacher(
  data: CreateTeacherPayload,
  forceCreate?: boolean
): Promise<ApiResponse<TeacherDetail>> {
  const params = forceCreate ? { force_create: 'true' } : {};
  return teachersApi.create<ApiResponse<TeacherDetail>>(data, params);
}

/**
 * Update an existing teacher
 */
export async function updateTeacher(
  publicId: string,
  data: UpdateTeacherPayload
): Promise<ApiResponse<TeacherDetail>> {
  return teachersApi.replace<ApiResponse<TeacherDetail>>(publicId, data);
}

/**
 * Delete a teacher (soft delete)
 */
export async function deleteTeacher(publicId: string): Promise<ApiResponse<null>> {
  return teachersApi.remove<ApiResponse<null>>(publicId);
}

/**
 * Bulk upload teachers from Excel file
 */
export async function bulkUploadTeachers(file: File): Promise<TeacherBulkUploadResponse['data']> {
  const formData = new FormData();
  formData.append('file', file);

  const body = await teachersApi.bulkUpload<TeacherBulkUploadResponse>(formData, {
    timeout: API_CONFIG.HEAVY_TIMEOUT,
  });

  return body.data;
}

/**
 * Download teacher bulk import template
 */
export async function downloadTeacherTemplate(): Promise<Blob> {
  return teachersApi.template();
}

/**
 * Activate a deactivated teacher
 */
export async function reactivateTeacher(publicId: string): Promise<ApiResponse<Teacher>> {
  return teachersApi.activate<ApiResponse<Teacher>>(publicId);
}

/**
 * Reissue the email verification / password setup link for an unverified teacher
 */
export async function resendTeacherVerification(publicId: string): Promise<ApiResponse<null>> {
  return teachersApi.resendVerification<ApiResponse<null>>(publicId);
}

/**
 * Validate email verification token and get user details
 */
export async function validateVerificationToken(token: string): Promise<{
  email: string;
  username: string;
  first_name: string;
  last_name: string;
}> {
  const body = await teachersApi.checkVerification<
    ApiResponse<{
      email: string;
      username: string;
      first_name: string;
      last_name: string;
    }>
  >({ token });
  return body.data;
}

/**
 * Verify email and set password for new teacher
 */
export async function verifyEmailAndSetPassword(data: {
  token: string;
  password: string;
  confirm_password: string;
}): Promise<{
  username: string;
  email: string;
}> {
  // The password and the link's token travel encrypted (lib/encrypted-passwords.ts).
  const body = await teachersApi.verifyEmail<
    ApiResponse<{
      username: string;
      email: string;
    }>
  >(await withEncryptedPasswords(ENCRYPTED_PASSWORD_PURPOSE.SET_PASSWORD, data));
  return body.data;
}
