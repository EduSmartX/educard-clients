/**
 * Students API
 */

import {
  ErrorMessages,
  STUDENT_URLS,
  createStudentsApi,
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
import { DownloadError } from '@/api/download-to-file';
import {
  safeDelete,
  bulkUploadExcel,
  type BulkUploadResponse,
} from '@/api/shared-api-utils';

const studentsApi = createStudentsApi(apiClient);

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
  return withWholeList(params ?? {}, pageParams =>
    studentsApi.list<StudentListResponse>({
      embed_images: true,
      ...pageParams,
    }),
  );
}

export async function getStudentById(
  publicId: string,
  isDeleted?: boolean,
): Promise<StudentDetailResponse> {
  return studentsApi.get<StudentDetailResponse>(
    publicId,
    isDeleted ? { is_deleted: true } : undefined,
  );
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
  return studentsApi.classCreate<StudentDetailResponse>(classId, data, params);
}

export async function updateStudent(
  publicId: string,
  data: Partial<Student>,
): Promise<ApiMessageResponse> {
  return studentsApi.update<ApiMessageResponse>(publicId, data);
}

export async function deleteStudent(
  publicId: string,
  classId?: string,
): Promise<ApiMessageResponse> {
  return safeDelete(
    () =>
      classId
        ? studentsApi.classRemove<ApiMessageResponse>(classId, publicId)
        : studentsApi.remove<ApiMessageResponse>(publicId),
    'Student deleted successfully',
  );
}

export async function restoreStudent(
  publicId: string,
  classId?: string,
): Promise<StudentDetailResponse> {
  return classId
    ? studentsApi.classActivate<StudentDetailResponse>(classId, publicId)
    : studentsApi.activate<StudentDetailResponse>(publicId);
}

/**
 * Download student bulk import template and save to Downloads folder
 */
export async function downloadStudentTemplate(minimalFields = false): Promise<{
  success: boolean;
  message: string;
  filePath?: string;
}> {
  const { downloadAndSaveFile } = await import('@/utils/download-template');

  const params: Record<string, string> = minimalFields
    ? { minimal_fields: 'true' }
    : {};
  const fileName = minimalFields
    ? 'students_template_minimal.xlsx'
    : 'students_template.xlsx';
  return downloadAndSaveFile({ url: STUDENT_URLS.template, params }, fileName);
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
  return bulkUploadExcel(studentsApi.bulkUpload, fileUri, fileName, params);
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
function downloadErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof DownloadError) {
    return error.serverMessage ?? fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

export async function exportStudentsData(
  payload: ExportStudentsPayload = {},
): Promise<{ success: boolean; message: string; filePath?: string }> {
  const { downloadAndSaveFile } = await import('@/utils/download-template');

  try {
    const timestamp = toApiDate(new Date());
    const fileName = `students_export_${timestamp}.xlsx`;
    return await downloadAndSaveFile(
      {
        url: STUDENT_URLS.export,
        method: 'POST',
        body: payload,
      },
      fileName,
    );
  } catch (error) {
    throw new Error(
      downloadErrorMessage(error, 'Export failed. Please try again.'),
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
  const { downloadAndSaveFile } = await import('@/utils/download-template');

  try {
    const timestamp = toApiDate(new Date());
    const fileName = `class_credentials_${timestamp}.xlsx`;
    return await downloadAndSaveFile(
      kind === 'reset'
        ? { url: STUDENT_URLS.resetPasswords(classId), method: 'POST' }
        : { url: STUDENT_URLS.credentials(classId) },
      fileName,
    );
  } catch (error) {
    throw new Error(
      downloadErrorMessage(
        error,
        kind === 'reset'
          ? ErrorMessages.STUDENT.RESET_PASSWORDS_FAILED
          : ErrorMessages.STUDENT.DOWNLOAD_PASSWORDS_FAILED,
      ),
    );
  }
}

// Every student's password status in a class, for the Class Passwords screen (no passwords)
export async function getClassPasswordStatus(
  classId: string,
): Promise<ClassPasswordStatus> {
  const body =
    await studentsApi.passwordStatus<ApiDetailResponse<ClassPasswordStatus>>(
      classId,
    );
  return body.data;
}

// Show one student's current temporary password again, without changing it (logged)
export async function getStudentTemporaryPassword(
  classId: string,
  publicId: string,
): Promise<StudentTemporaryPassword> {
  const body = await studentsApi.temporaryPassword<
    ApiDetailResponse<StudentTemporaryPassword>
  >(classId, publicId);
  return body.data;
}

// New random temporary password for a student without a verified email/phone
export async function setStudentTemporaryPassword(
  classId: string,
  publicId: string,
): Promise<StudentTemporaryPassword> {
  const body = await studentsApi.setTemporaryPassword<
    ApiDetailResponse<StudentTemporaryPassword>
  >(classId, publicId);
  return body.data;
}
