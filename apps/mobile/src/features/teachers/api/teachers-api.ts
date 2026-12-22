/**
 * Teachers Feature — API Layer
 *
 * Permission Model:
 * - Admin: Full CRUD access via /teacher/admin/ endpoints
 * - Teacher: Read-only access via /teacher/employee/ endpoints (masked phone numbers)
 */

import type {
  Teacher,
  TeacherDetail,
  CreateTeacherPayload,
  ApiListResponse,
  ApiDetailResponse,
  ApiMessageResponse,
} from '@educard/shared';
import { withWholeList } from '@educard/shared';

import { apiClient } from '@/api/client';
import {
  createRoleBasedUrlResolver,
  safeDelete,
  bulkUploadExcel,
  type BulkUploadResponse,
} from '@/api/shared-api-utils';

const ADMIN_BASE_URL = '/teacher/admin/';
const EMPLOYEE_BASE_URL = '/teacher/employee/';

const getBaseUrl = createRoleBasedUrlResolver(
  ADMIN_BASE_URL,
  EMPLOYEE_BASE_URL,
);

export type TeacherListResponse = ApiListResponse<Teacher>;

export interface TeacherQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  ordering?: string;
  is_deleted?: boolean;
  gender?: string;
  designation?: string;
  embed_images?: boolean;
}

/** Teacher list; a page_size above 100 returns every teacher (withWholeList). */
export function getTeachers(
  params?: TeacherQueryParams,
  userRole?: string | null,
): Promise<TeacherListResponse> {
  return withWholeList(params ?? {}, async pageParams => {
    const baseUrl = getBaseUrl(userRole, false);
    const queryParams = { embed_images: true, ...pageParams };
    const response = await apiClient.get<TeacherListResponse>(baseUrl, {
      params: queryParams,
    });
    return response.data;
  });
}

export async function getTeacherById(
  publicId: string,
  isDeleted?: boolean,
  userRole?: string | null,
): Promise<ApiDetailResponse<TeacherDetail>> {
  const baseUrl = getBaseUrl(userRole, false);
  const response = await apiClient.get<ApiDetailResponse<TeacherDetail>>(
    `${baseUrl}${publicId}/`,
    isDeleted ? { params: { is_deleted: true } } : undefined,
  );
  return response.data;
}

export async function createTeacher(
  data: CreateTeacherPayload,
  forceCreate?: boolean,
): Promise<ApiDetailResponse<TeacherDetail>> {
  const params = forceCreate ? { force_create: 'true' } : {};
  const response = await apiClient.post<ApiDetailResponse<TeacherDetail>>(
    ADMIN_BASE_URL,
    data,
    {
      params,
    },
  );
  return response.data;
}

export async function updateTeacher(
  publicId: string,
  data: Partial<CreateTeacherPayload>,
): Promise<ApiDetailResponse<TeacherDetail>> {
  const response = await apiClient.patch<ApiDetailResponse<TeacherDetail>>(
    `${ADMIN_BASE_URL}${publicId}/`,
    data,
  );
  return response.data;
}

export async function deleteTeacher(
  publicId: string,
): Promise<ApiMessageResponse> {
  return safeDelete(
    `${ADMIN_BASE_URL}${publicId}/`,
    'Teacher deleted successfully',
  );
}

export async function restoreTeacher(
  publicId: string,
): Promise<ApiDetailResponse<Teacher>> {
  const response = await apiClient.post<ApiDetailResponse<Teacher>>(
    `${ADMIN_BASE_URL}${publicId}/activate/`,
  );
  return response.data;
}

/**
 * Download teacher bulk import template
 */
export async function downloadTeacherTemplate(): Promise<ArrayBuffer> {
  const response = await apiClient.get<ArrayBuffer>(
    `${ADMIN_BASE_URL}download-template/`,
    {
      responseType: 'arraybuffer',
    },
  );
  return response.data;
}

/**
 * Bulk upload teachers from Excel file
 */
export async function bulkUploadTeachers(
  fileUri: string,
  fileName: string,
): Promise<BulkUploadResponse> {
  return bulkUploadExcel(`${ADMIN_BASE_URL}bulk-upload/`, fileUri, fileName);
}
