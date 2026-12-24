import api from '@/lib/api';
import { API_CONFIG, createStudentsApi, toApiDate, withWholeList } from '@educard/shared';
import type {
  Student,
  StudentListItem,
  CreateStudentPayload,
  UpdateStudentPayload,
  StudentQueryParams,
  BulkUploadResult,
  ExportStudentsPayload,
  StudentTemporaryPassword,
  ClassPasswordStatus,
} from '../types';
import type { ApiListResponse, ApiDetailResponse } from '@/lib/utils/api-response-handler';

// All users use the same endpoints; the backend handles permissions.
export const studentsApi = createStudentsApi(api);

// API Response types for transformation
interface StudentApiResponse {
  public_id: string;
  user_info: {
    public_id: string;
    username: string;
    full_name: string;
    email?: string;
    phone?: string;
    gender?: string;
  };
  class_info: {
    public_id: string;
    class_master_name: string;
    name: string;
  };
  roll_number: string;
  admission_number?: string;
  admission_date?: string;
  guardian_name?: string;
  gender?: string; // Some backends return gender at root level
  profile_photo_thumbnail?: string | null;
  is_deleted?: boolean;
  can_manage?: boolean; // Permission flag from backend
  can_self_reset_password?: boolean;
  created_at: string;
  updated_at: string;
  created_by_public_id?: string | null;
  created_by_name?: string | null;
  updated_by_public_id?: string | null;
  updated_by_name?: string | null;
}

// Organization-level (read-only, list all students); a page_size above 100 returns every row
export function fetchStudents(
  params: StudentQueryParams = {}
): Promise<ApiListResponse<StudentListItem>> {
  return withWholeList(params, fetchStudentsPage);
}

async function fetchStudentsPage(
  params: StudentQueryParams
): Promise<ApiListResponse<StudentListItem>> {
  // By default, embed images to reduce HTTP requests (Base64 data URIs)
  const queryParams = { embed_images: true, ...params };
  const body = await studentsApi.list<ApiListResponse<StudentApiResponse>>(queryParams);

  // Transform nested API response to flat StudentListItem
  const transformedData: StudentListItem[] = body.data.map((student: StudentApiResponse) => ({
    public_id: student.public_id,
    full_name: student.user_info?.full_name || '',
    roll_number: student.roll_number || '',
    admission_number: student.admission_number || '',
    admission_date: student.admission_date,
    email: student.user_info?.email || '',
    phone: student.user_info?.phone || '',
    class_name: student.class_info?.name || '',
    class_id: student.class_info?.public_id || '',
    class_master_name: student.class_info?.class_master_name || '',
    // Gender can be in user_info or at root level (depending on backend)
    gender: (student.user_info?.gender || student.gender || '') as StudentListItem['gender'],
    is_active: !student.is_deleted,
    can_manage: student.can_manage ?? true, // Use backend value, default to true if not provided
    can_self_reset_password: student.can_self_reset_password ?? false,
    profile_photo_thumbnail: student.profile_photo_thumbnail ?? null,
  }));

  return {
    ...body,
    data: transformedData,
  };
}

export async function fetchStudent(publicId: string, isDeleted = false): Promise<Student> {
  const params = isDeleted ? { is_deleted: 'true' } : {};
  const body = await studentsApi.get<ApiDetailResponse<Student>>(publicId, params);
  return body.data;
}

// Class-level (full CRUD) - Uses class-based endpoints
export async function createStudent(
  classId: string,
  payload: CreateStudentPayload,
  forceCreate?: boolean
): Promise<Student> {
  const params = forceCreate ? { force_create: 'true' } : {};

  const body = await studentsApi.classCreate<ApiDetailResponse<Student>>(classId, payload, params);
  return body.data;
}

export async function updateStudent(
  classId: string,
  publicId: string,
  payload: UpdateStudentPayload
): Promise<Student> {
  const body = await studentsApi.classUpdate<ApiDetailResponse<Student>>(
    classId,
    publicId,
    payload
  );
  return body.data;
}

export async function deleteStudent(classId: string, publicId: string): Promise<void> {
  await studentsApi.classRemove(classId, publicId);
}

export async function reactivateStudent(classId: string, publicId: string): Promise<Student> {
  const body = await studentsApi.classActivate<ApiDetailResponse<Student>>(classId, publicId);
  return body.data;
}

// Class credentials Excel file (each student's username and temporary password, plus slips)
export interface ClassCredentialsFile {
  blob: Blob;
  filename: string;
}

function credentialsFile(response: {
  data: Blob;
  headers?: Record<string, unknown>;
}): ClassCredentialsFile {
  const disposition = response.headers?.['content-disposition'] as string | undefined;
  const filenameMatch = disposition?.match(/filename="?([^"]+)"?/);
  const fallbackName = `class_credentials_${toApiDate(new Date())}.xlsx`;
  return { blob: response.data, filename: filenameMatch?.[1] ?? fallbackName };
}

// Give each student who has not set their own password a new random one; returns the file
export async function resetClassPasswords(classId: string): Promise<ClassCredentialsFile> {
  const response = await studentsApi.resetPasswordsFile(classId, {
    timeout: API_CONFIG.HEAVY_TIMEOUT,
  });
  return credentialsFile(response);
}

// Download the class's current temporary passwords again, without changing any
export async function downloadClassCredentials(classId: string): Promise<ClassCredentialsFile> {
  const response = await studentsApi.credentialsFile(classId, {
    timeout: API_CONFIG.HEAVY_TIMEOUT,
  });
  return credentialsFile(response);
}

// Every student's password status in a class, for the Class Passwords page (no passwords)
export async function fetchClassPasswordStatus(classId: string): Promise<ClassPasswordStatus> {
  const body = await studentsApi.passwordStatus<ApiDetailResponse<ClassPasswordStatus>>(classId);
  return body.data;
}

// Show one student's current temporary password again, without changing it (logged)
export async function fetchStudentTemporaryPassword(
  classId: string,
  publicId: string
): Promise<StudentTemporaryPassword> {
  const body = await studentsApi.temporaryPassword<ApiDetailResponse<StudentTemporaryPassword>>(
    classId,
    publicId
  );
  return body.data;
}

// New random temporary password for one student without a verified email/phone, shown once
export async function setStudentTemporaryPassword(
  classId: string,
  publicId: string
): Promise<StudentTemporaryPassword> {
  const body = await studentsApi.setTemporaryPassword<ApiDetailResponse<StudentTemporaryPassword>>(
    classId,
    publicId
  );
  return body.data;
}

// Bulk operations
export async function downloadStudentTemplate(minimalFields = false): Promise<Blob> {
  const params = minimalFields ? { minimal_fields: 'true' } : {};
  return studentsApi.template(params);
}

export async function bulkUploadStudents(file: File): Promise<BulkUploadResult> {
  const formData = new FormData();
  formData.append('file', file);

  return studentsApi.bulkUpload<BulkUploadResult>(formData, {
    timeout: API_CONFIG.HEAVY_TIMEOUT,
  });
}

export async function exportStudents(payload: ExportStudentsPayload = {}): Promise<Blob> {
  return studentsApi.export(payload, { timeout: API_CONFIG.HEAVY_TIMEOUT });
}
