/**
 * Subjects API Client
 */

import { createSubjectsApi, withWholeList } from '@educard/shared';
import apiClient from '@/lib/api';
import type { ApiListResponse } from '@/lib/utils/api-response-handler';
import type {
  Subject,
  SubjectListParams,
  SubjectCreatePayload,
  SubjectUpdatePayload,
  SubjectBulkUploadPayload,
} from '../types/subject';

// All users use the same endpoint; the backend handles permissions.
export const subjectsApi = createSubjectsApi(apiClient);

/**
 * Fetch list of subjects
 */
export function fetchSubjects(params?: SubjectListParams): Promise<ApiListResponse<Subject>> {
  return withWholeList(params ?? {}, fetchSubjectsPage);
}

/** A subject without a can_manage value from the backend is treated as manageable in the UI. */
async function fetchSubjectsPage(params?: SubjectListParams): Promise<ApiListResponse<Subject>> {
  const queryParams = new URLSearchParams();

  if (params?.page) {
    queryParams.append('page', params.page.toString());
  }
  if (params?.page_size) {
    queryParams.append('page_size', params.page_size.toString());
  }
  if (params?.search) {
    queryParams.append('search', params.search);
  }
  if (params?.class_assigned) {
    queryParams.append('class_assigned', params.class_assigned);
  }
  if (params?.subject_master) {
    queryParams.append('subject_master', params.subject_master.toString());
  }
  if (params?.teacher) {
    queryParams.append('teacher', params.teacher);
  }
  if (params?.is_deleted !== undefined) {
    queryParams.append('is_deleted', params.is_deleted.toString());
  }

  const body = await subjectsApi.list<ApiListResponse<Subject>>(queryParams);

  if (body.data) {
    body.data = body.data.map((subject) => ({
      ...subject,
      can_manage: subject.can_manage ?? true,
    }));
  }

  return body;
}

/**
 * Fetch single subject by public_id
 */
export async function fetchSubject(publicId: string, isDeleted = false): Promise<Subject> {
  const params = isDeleted ? { is_deleted: 'true' } : {};
  const body = await subjectsApi.get<{ success: boolean; data: Subject }>(publicId, params);
  return body.data;
}

/**
 * Create a new subject
 */
export async function createSubject(
  data: SubjectCreatePayload,
  forceCreate = false
): Promise<Subject> {
  const params = forceCreate ? { force_create: 'true' } : {};
  const body = await subjectsApi.create<{ success: boolean; data: Subject }>(data, params);
  return body.data;
}

/**
 * Update an existing subject
 */
export async function updateSubject(
  publicId: string,
  data: SubjectUpdatePayload
): Promise<Subject> {
  const body = await subjectsApi.update<{ success: boolean; data: Subject }>(publicId, data);
  return body.data;
}

/**
 * Delete a subject (soft delete)
 */
export async function deleteSubject(publicId: string): Promise<void> {
  await subjectsApi.remove(publicId);
}

/**
 * Reactivate a deleted subject
 */
export async function reactivateSubject(publicId: string): Promise<Subject> {
  const body = await subjectsApi.activate<{ success: boolean; data: Subject }>(publicId);
  return body.data;
}

/**
 * Bulk upload subjects
 */
export async function bulkUploadSubjects(data: SubjectBulkUploadPayload): Promise<{
  success: boolean;
  message: string;
  total_records: number;
  successful_records: number;
  failed_records: number;
  errors: Array<{ row: number; errors: Record<string, string[]> }>;
}> {
  const formData = new FormData();
  formData.append('file', data.file);

  return subjectsApi.bulkUpload(formData);
}

/**
 * Download subject template
 */
export async function downloadSubjectTemplate(): Promise<Blob> {
  return subjectsApi.template();
}
