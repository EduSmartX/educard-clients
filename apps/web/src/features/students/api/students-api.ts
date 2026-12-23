import api from '@/lib/api';
import { API_CONFIG, toApiDate, withWholeList } from '@educard/shared';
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

// Base URLs for students API (all users use same endpoints, backend handles permissions)
const STUDENTS_BASE = '/students'; // Organization-level list
const STUDENTS_BULK_BASE = '/students/bulk-operations'; // Bulk operations
const CLASS_STUDENTS_BASE = (classId: string) => `/students/classes/${classId}/students/`; // Class-level CRUD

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
  const response = await api.get<ApiListResponse<StudentApiResponse>>(STUDENTS_BASE, {
    params: queryParams,
  });

  // Transform nested API response to flat StudentListItem
  const transformedData: StudentListItem[] = response.data.data.map(
    (student: StudentApiResponse) => ({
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
    })
  );

  return {
    ...response.data,
    data: transformedData,
  };
}

export async function fetchStudent(publicId: string, isDeleted = false): Promise<Student> {
  const params = isDeleted ? { is_deleted: 'true' } : {};
  const response = await api.get<ApiDetailResponse<Student>>(`${STUDENTS_BASE}/${publicId}/`, {
    params,
  });
  return response.data.data;
}

// Class-level (full CRUD) - Uses class-based endpoints
export async function createStudent(
  classId: string,
  payload: CreateStudentPayload,
  forceCreate?: boolean
): Promise<Student> {
  const params = forceCreate ? { force_create: 'true' } : {};

  const response = await api.post<ApiDetailResponse<Student>>(
    CLASS_STUDENTS_BASE(classId),
    payload,
    { params }
  );
  return response.data.data;
}

export async function updateStudent(
  classId: string,
  publicId: string,
  payload: UpdateStudentPayload
): Promise<Student> {
  const response = await api.patch<ApiDetailResponse<Student>>(
    `${CLASS_STUDENTS_BASE(classId)}${publicId}/`,
    payload
  );
  return response.data.data;
}

export async function deleteStudent(classId: string, publicId: string): Promise<void> {
  await api.delete(`${CLASS_STUDENTS_BASE(classId)}${publicId}/`);
}

export async function reactivateStudent(classId: string, publicId: string): Promise<Student> {
  const response = await api.post<ApiDetailResponse<Student>>(
    `${CLASS_STUDENTS_BASE(classId)}${publicId}/activate/`
  );
  return response.data.data;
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
  const response = await api.post(`${CLASS_STUDENTS_BASE(classId)}reset-passwords/`, undefined, {
    responseType: 'blob',
    timeout: API_CONFIG.HEAVY_TIMEOUT,
  });
  return credentialsFile(response);
}

// Download the class's current temporary passwords again, without changing any
export async function downloadClassCredentials(classId: string): Promise<ClassCredentialsFile> {
  const response = await api.get(`${CLASS_STUDENTS_BASE(classId)}credentials/`, {
    responseType: 'blob',
    timeout: API_CONFIG.HEAVY_TIMEOUT,
  });
  return credentialsFile(response);
}

// Every student's password status in a class, for the Class Passwords page (no passwords)
export async function fetchClassPasswordStatus(classId: string): Promise<ClassPasswordStatus> {
  const response = await api.get<ApiDetailResponse<ClassPasswordStatus>>(
    `${CLASS_STUDENTS_BASE(classId)}password-status/`
  );
  return response.data.data;
}

// Show one student's current temporary password again, without changing it (logged)
export async function fetchStudentTemporaryPassword(
  classId: string,
  publicId: string
): Promise<StudentTemporaryPassword> {
  const response = await api.get<ApiDetailResponse<StudentTemporaryPassword>>(
    `${CLASS_STUDENTS_BASE(classId)}${publicId}/temporary-password/`
  );
  return response.data.data;
}

// New random temporary password for one student without a verified email/phone, shown once
export async function setStudentTemporaryPassword(
  classId: string,
  publicId: string
): Promise<StudentTemporaryPassword> {
  const response = await api.post<ApiDetailResponse<StudentTemporaryPassword>>(
    `${CLASS_STUDENTS_BASE(classId)}${publicId}/set-temporary-password/`
  );
  return response.data.data;
}

// Bulk operations
export async function downloadStudentTemplate(minimalFields = false): Promise<Blob> {
  const params = minimalFields ? { minimal_fields: 'true' } : {};
  const response = await api.get(`${STUDENTS_BULK_BASE}/download_template/`, {
    params,
    responseType: 'blob',
  });
  return response.data;
}

export async function bulkUploadStudents(file: File): Promise<BulkUploadResult> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await api.post<BulkUploadResult>(
    `${STUDENTS_BULK_BASE}/bulk_upload/`,
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: API_CONFIG.HEAVY_TIMEOUT,
    }
  );
  return response.data;
}

export async function exportStudents(payload: ExportStudentsPayload = {}): Promise<Blob> {
  const response = await api.post(`${STUDENTS_BULK_BASE}/export_students_data/`, payload, {
    responseType: 'blob',
    timeout: API_CONFIG.HEAVY_TIMEOUT,
  });
  return response.data;
}

// Managed Classes - This endpoint doesn't exist in the reverted backend
// Remove this function as it's not supported
// export async function fetchManagedClasses(): Promise<ManagedClass[]> {
//   const response = await api.get<ManagedClassesResponse>(`${STUDENTS_BASE}/managed-classes/`);
//   return response.data.data.classes;
// }
