/**
 * Subjects Feature — API Layer
 *
 * Permission Model:
 * - Admin: Full CRUD access
 * - Teacher (Class Teacher): Can manage subjects in their assigned classes
 * - Teacher (Other): Read-only access
 */

import {
  SUBJECT_URLS,
  createSubjectsApi,
  type Subject,
  type ApiListResponse,
  type ApiDetailResponse,
  type ApiMessageResponse,
} from '@educard/shared';

import { apiClient } from '@/api/client';
import {
  safeDelete,
  bulkUploadExcel,
  type BulkUploadResponse,
} from '@/api/shared-api-utils';

const subjectsApi = createSubjectsApi(apiClient);

export type SubjectListResponse = ApiListResponse<Subject>;
export type SubjectDetailResponse = ApiDetailResponse<Subject>;

export interface SubjectQueryParams {
  search?: string;
  class_id?: string;
  class_assigned?: string;
  is_active?: boolean;
  page?: number;
  page_size?: number;
  ordering?: string;
  is_deleted?: boolean;
}

export async function getSubjects(
  params?: SubjectQueryParams,
): Promise<SubjectListResponse> {
  return subjectsApi.list<SubjectListResponse>(params);
}

export async function getSubjectById(
  publicId: string,
  isDeleted?: boolean,
): Promise<SubjectDetailResponse> {
  return subjectsApi.get<SubjectDetailResponse>(
    publicId,
    isDeleted ? { is_deleted: true } : undefined,
  );
}

export async function createSubject(
  data: Partial<Subject>,
  forceCreate?: boolean,
): Promise<SubjectDetailResponse> {
  const params = forceCreate ? { force_create: 'true' } : {};
  return subjectsApi.create<SubjectDetailResponse>(data, params);
}

export async function updateSubject(
  publicId: string,
  data: Partial<Subject>,
): Promise<ApiMessageResponse> {
  return subjectsApi.update<ApiMessageResponse>(publicId, data);
}

export async function deleteSubject(
  publicId: string,
): Promise<ApiMessageResponse> {
  return safeDelete(
    () => subjectsApi.remove<ApiMessageResponse>(publicId),
    'Subject deleted successfully',
  );
}

export async function restoreSubject(
  publicId: string,
): Promise<SubjectDetailResponse> {
  return subjectsApi.activate<SubjectDetailResponse>(publicId);
}

export async function getSubjectsByClass(
  classId: string,
): Promise<SubjectListResponse> {
  return subjectsApi.list<SubjectListResponse>({
    class_assigned: classId,
    page_size: 100,
  });
}

/**
 * Download subject bulk import template and save to Downloads folder
 */
export async function downloadSubjectTemplate(): Promise<{
  success: boolean;
  message: string;
  filePath?: string;
}> {
  const { downloadAndSaveFile } = await import('@/utils/download-template');

  return downloadAndSaveFile(
    { url: SUBJECT_URLS.template },
    'subjects_template.xlsx',
  );
}

/**
 * Bulk upload subjects from Excel file
 */
export async function bulkUploadSubjects(
  fileUri: string,
  fileName: string,
): Promise<BulkUploadResponse> {
  return bulkUploadExcel(subjectsApi.bulkUpload, fileUri, fileName);
}
