/**
 * Students API
 */

import {
  API_ENDPOINTS,
  ErrorMessages,
  toApiDate,
  withWholeList,
} from '@educard/shared';
import type {
  Student,
  ApiListResponse,
  ApiDetailResponse,
  ApiMessageResponse,
  ClassPasswordStatus,
  StudentTemporaryPassword,
} from '@educard/shared';

import { apiClient } from '@/api/client';
import {
  safeDelete,
  bulkUploadExcel,
  type BulkUploadResponse,
} from '@/api/shared-api-utils';

export type StudentListResponse = ApiListResponse<Student>;
export type StudentDetailResponse = ApiDetailResponse<Student>;

export interface StudentQueryParams {
  search?: string;
  class_id?: string;
  page?: number;
  page_size?: number;
  ordering?: string;
  is_active?: boolean;
  embed_images?: boolean;
  user__gender?: string;
  admission_date_from?: string;
  admission_date_to?: string;
  is_deleted?: boolean;
}

/** Student list; a page_size above 100 returns every student (withWholeList). */
export function getStudents(
  params?: StudentQueryParams,
): Promise<StudentListResponse> {
  return withWholeList(params ?? {}, async pageParams => {
    const queryParams = { embed_images: true, ...pageParams };
    const response = await apiClient.get<StudentListResponse>(
      API_ENDPOINTS.STUDENTS.LIST,
      {
        params: queryParams,
      },
    );
    return response.data;
  });
}

export async function getStudentById(
  publicId: string,
  isDeleted?: boolean,
): Promise<StudentDetailResponse> {
  const response = await apiClient.get<StudentDetailResponse>(
    API_ENDPOINTS.STUDENTS.DETAIL(publicId),
    isDeleted ? { params: { is_deleted: true } } : undefined,
  );
  return response.data;
}

export async function createStudent(
  data: Partial<Student> & { class_id: string },
  forceCreate?: boolean,
): Promise<StudentDetailResponse> {
  const classId = data.class_id;
  if (!classId) {
    throw new Error('class_id is required to create a student');
  }
  const params = forceCreate ? { force_create: 'true' } : {};
  const response = await apiClient.post<StudentDetailResponse>(
    API_ENDPOINTS.STUDENTS.CLASS_LEVEL.CREATE(classId),
    data,
    { params },
  );
  return response.data;
}

export async function updateStudent(
  publicId: string,
  data: Partial<Student>,
): Promise<ApiMessageResponse> {
  const response = await apiClient.patch<ApiMessageResponse>(
    API_ENDPOINTS.STUDENTS.PATCH(publicId),
    data,
  );
  return response.data;
}

export async function deleteStudent(
  publicId: string,
  classId?: string,
): Promise<ApiMessageResponse> {
  const url = classId
    ? API_ENDPOINTS.STUDENTS.CLASS_LEVEL.DELETE(classId, publicId)
    : API_ENDPOINTS.STUDENTS.DELETE(publicId);
  return safeDelete(url, 'Student deleted successfully');
}

export async function restoreStudent(
  publicId: string,
  classId?: string,
): Promise<StudentDetailResponse> {
  const url = classId
    ? API_ENDPOINTS.STUDENTS.CLASS_LEVEL.ACTIVATE(classId, publicId)
    : `${API_ENDPOINTS.STUDENTS.DETAIL(publicId)}activate/`;
  const response = await apiClient.post<StudentDetailResponse>(url);
  return response.data;
}

/**
 * Download student bulk import template and save to Downloads folder
 */
export async function downloadStudentTemplate(minimalFields = false): Promise<{
  success: boolean;
  message: string;
  filePath?: string;
}> {
  const { downloadAndSaveTemplate } = await import('@/utils/download-template');

  const params = minimalFields ? { minimal_fields: 'true' } : {};
  const response = await apiClient.get(
    '/students/bulk-operations/download_template/',
    {
      params,
      responseType: 'arraybuffer',
    },
  );

  const fileName = minimalFields
    ? 'students_template_minimal.xlsx'
    : 'students_template.xlsx';
  return downloadAndSaveTemplate(response.data as ArrayBuffer, fileName);
}

/**
 * Bulk upload students from Excel file
 */
export async function bulkUploadStudents(
  fileUri: string,
  fileName: string,
  minimalFields = false,
): Promise<BulkUploadResponse> {
  const params = minimalFields ? { minimal_fields: 'true' } : undefined;
  return bulkUploadExcel(
    '/students/bulk-operations/bulk_upload/',
    fileUri,
    fileName,
    params,
  );
}

export interface ExportStudentsPayload {
  class_id?: string;
  class_ids?: string[];
  gender?: string;
  search?: string;
  /** Email a copy to the requester's own verified address (the server sends it nowhere else). */
  send_email?: boolean;
}

/**
 * Export students data as Excel and optionally send via email.
 */
function extractArrayBufferErrorMessage(
  error: unknown,
  fallback: string,
): string {
  const data = (error as { response?: { data?: unknown } })?.response?.data;
  if (data instanceof ArrayBuffer && data.byteLength > 0) {
    try {
      const bytes = new Uint8Array(data);
      let text = '';
      for (const byte of bytes) {
        text += String.fromCodePoint(byte);
      }
      const json = JSON.parse(text) as { message?: string; detail?: string };
      return json.message || json.detail || fallback;
    } catch {
      // response body was not JSON
    }
  }
  return error instanceof Error ? error.message : fallback;
}

export async function exportStudentsData(
  payload: ExportStudentsPayload = {},
): Promise<{ success: boolean; message: string; filePath?: string }> {
  const { downloadAndSaveTemplate } = await import('@/utils/download-template');

  try {
    const response = await apiClient.post(
      '/students/bulk-operations/export_students_data/',
      payload,
      { responseType: 'arraybuffer' },
    );

    const timestamp = toApiDate(new Date());
    const fileName = `students_export_${timestamp}.xlsx`;
    return downloadAndSaveTemplate(response.data as ArrayBuffer, fileName);
  } catch (error) {
    throw new Error(
      extractArrayBufferErrorMessage(error, 'Export failed. Please try again.'),
    );
  }
}

type SavedFile = { success: boolean; message: string; filePath?: string };

// Reset gives each student who has not set their own password a new random one;
// download repeats the current ones and changes nothing. Both save the credentials Excel.
export async function classPasswordsFile(
  classId: string,
  kind: 'reset' | 'download',
): Promise<SavedFile> {
  const { downloadAndSaveTemplate } = await import('@/utils/download-template');
  const base = `/students/classes/${classId}/students/`;

  try {
    const response =
      kind === 'reset'
        ? await apiClient.post(`${base}reset-passwords/`, undefined, {
            responseType: 'arraybuffer',
          })
        : await apiClient.get(`${base}credentials/`, {
            responseType: 'arraybuffer',
          });

    const timestamp = toApiDate(new Date());
    const fileName = `class_credentials_${timestamp}.xlsx`;
    return downloadAndSaveTemplate(response.data as ArrayBuffer, fileName);
  } catch (error) {
    throw new Error(
      extractArrayBufferErrorMessage(
        error,
        kind === 'reset'
          ? ErrorMessages.STUDENT.RESET_PASSWORDS_FAILED
          : ErrorMessages.STUDENT.DOWNLOAD_PASSWORDS_FAILED,
      ),
    );
  }
}

const classStudentsBase = (classId: string) =>
  `/students/classes/${classId}/students/`;

// Every student's password status in a class, for the Class Passwords screen (no passwords)
export async function getClassPasswordStatus(
  classId: string,
): Promise<ClassPasswordStatus> {
  const response = await apiClient.get<ApiDetailResponse<ClassPasswordStatus>>(
    `${classStudentsBase(classId)}password-status/`,
  );
  return response.data.data;
}

// Show one student's current temporary password again, without changing it (logged)
export async function getStudentTemporaryPassword(
  classId: string,
  publicId: string,
): Promise<StudentTemporaryPassword> {
  const response = await apiClient.get<
    ApiDetailResponse<StudentTemporaryPassword>
  >(`${classStudentsBase(classId)}${publicId}/temporary-password/`);
  return response.data.data;
}

// New random temporary password for a student without a verified email/phone
export async function setStudentTemporaryPassword(
  classId: string,
  publicId: string,
): Promise<StudentTemporaryPassword> {
  const response = await apiClient.post<
    ApiDetailResponse<StudentTemporaryPassword>
  >(`${classStudentsBase(classId)}${publicId}/set-temporary-password/`);
  return response.data.data;
}
