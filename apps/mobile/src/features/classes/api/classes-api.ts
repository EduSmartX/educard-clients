/**
 * Classes Feature — API Layer
 *
 * Permission Model:
 * - Admin: Full CRUD access via /classes/admin/ endpoints
 * - Teacher: Read-only access via /classes/employee/ endpoints
 */

import type {
  Class,
  ClassDetail,
  ApiListResponse,
  ApiDetailResponse,
  ApiMessageResponse,
} from '@educard/shared';
import { CLASS_URLS, createClassesApi, withWholeList } from '@educard/shared';

import { apiClient } from '@/api/client';
import {
  roleScope,
  safeDeleteVoid,
  bulkUploadExcel,
  type BulkUploadResponse,
} from '@/api/shared-api-utils';

const classesApi = createClassesApi(apiClient);

export type ClassListResponse = ApiListResponse<Class>;
export type ClassDetailResponse = ApiDetailResponse<ClassDetail>;

export interface ClassQueryParams {
  search?: string;
  grade?: string;
  academic_year?: string;
  is_active?: boolean;
  page?: number;
  page_size?: number;
  ordering?: string;
  for_student_form?: boolean;
  for_subject_form?: boolean;
}

/** Class list; a page_size above 100 returns every class (withWholeList). */
export function getClasses(
  params?: ClassQueryParams,
  userRole?: string | null,
): Promise<ClassListResponse> {
  return withWholeList(params ?? {}, pageParams =>
    classesApi.list<ClassListResponse>(roleScope(userRole), pageParams),
  );
}

export async function getClassById(
  publicId: string,
  isDeleted?: boolean,
  userRole?: string | null,
): Promise<ClassDetailResponse> {
  return classesApi.get<ClassDetailResponse>(
    roleScope(userRole),
    publicId,
    isDeleted ? { is_deleted: true } : undefined,
  );
}

export async function createClass(
  data: Partial<Class>,
  forceCreate?: boolean,
): Promise<ClassDetailResponse> {
  const params = forceCreate ? { force_create: 'true' } : {};
  return classesApi.create<ClassDetailResponse>(data, params);
}

export async function updateClass(
  publicId: string,
  data: Partial<Class>,
): Promise<ApiMessageResponse> {
  return classesApi.update<ApiMessageResponse>(publicId, data);
}

export async function deleteClass(publicId: string): Promise<void> {
  return safeDeleteVoid(() => classesApi.remove(publicId));
}

export async function restoreClass(
  publicId: string,
): Promise<ClassDetailResponse> {
  return classesApi.activate<ClassDetailResponse>(publicId);
}

/**
 * Download the class bulk import template and save it (Downloads on Android, share on iOS)
 */
export async function downloadClassTemplate(): Promise<{
  success: boolean;
  message: string;
  filePath?: string;
}> {
  const { downloadAndSaveFile } = await import('@/utils/download-template');
  return downloadAndSaveFile(
    { url: CLASS_URLS.template },
    'classes_template.xlsx',
  );
}

/**
 * Bulk upload classes from Excel file
 */
export async function bulkUploadClasses(
  fileUri: string,
  fileName: string,
): Promise<BulkUploadResponse> {
  return bulkUploadExcel(classesApi.bulkUpload, fileUri, fileName);
}
