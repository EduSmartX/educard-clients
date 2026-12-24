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
import {
  TEACHER_URLS,
  createTeachersApi,
  withWholeList,
} from '@educard/shared';

import { apiClient } from '@/api/client';
import {
  roleScope,
  safeDelete,
  bulkUploadExcel,
  type BulkUploadResponse,
} from '@/api/shared-api-utils';

const teachersApi = createTeachersApi(apiClient);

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
  return withWholeList(params ?? {}, pageParams =>
    teachersApi.list<TeacherListResponse>(roleScope(userRole), {
      embed_images: true,
      ...pageParams,
    }),
  );
}

export async function getTeacherById(
  publicId: string,
  isDeleted?: boolean,
  userRole?: string | null,
): Promise<ApiDetailResponse<TeacherDetail>> {
  return teachersApi.get<ApiDetailResponse<TeacherDetail>>(
    roleScope(userRole),
    publicId,
    isDeleted ? { is_deleted: true } : undefined,
  );
}

export async function createTeacher(
  data: CreateTeacherPayload,
  forceCreate?: boolean,
): Promise<ApiDetailResponse<TeacherDetail>> {
  const params = forceCreate ? { force_create: 'true' } : {};
  return teachersApi.create<ApiDetailResponse<TeacherDetail>>(data, params);
}

export async function updateTeacher(
  publicId: string,
  data: Partial<CreateTeacherPayload>,
): Promise<ApiDetailResponse<TeacherDetail>> {
  return teachersApi.update<ApiDetailResponse<TeacherDetail>>(publicId, data);
}

export async function deleteTeacher(
  publicId: string,
): Promise<ApiMessageResponse> {
  return safeDelete(
    () => teachersApi.remove<ApiMessageResponse>(publicId),
    'Teacher deleted successfully',
  );
}

export async function restoreTeacher(
  publicId: string,
): Promise<ApiDetailResponse<Teacher>> {
  return teachersApi.activate<ApiDetailResponse<Teacher>>(publicId);
}

/**
 * Download the teacher bulk import template and save it (Downloads on Android, share on iOS)
 */
export async function downloadTeacherTemplate(): Promise<{
  success: boolean;
  message: string;
  filePath?: string;
}> {
  const { downloadAndSaveFile } = await import('@/utils/download-template');
  return downloadAndSaveFile(
    { url: TEACHER_URLS.template },
    'teachers_template.xlsx',
  );
}

/**
 * Bulk upload teachers from Excel file
 */
export async function bulkUploadTeachers(
  fileUri: string,
  fileName: string,
): Promise<BulkUploadResponse> {
  return bulkUploadExcel(teachersApi.bulkUpload, fileUri, fileName);
}
