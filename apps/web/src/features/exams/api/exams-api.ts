/**
 * Exams API Client
 *
 * Role-based API structure:
 * - Admin: Full CRUD on sessions, exams, marks
 * - Employee: Read sessions/exams, enter marks for assigned classes
 * - Parent: Read-only access to children's marks
 */

import apiClient from '@/lib/api';
import { isAdminUser } from '@/lib/utils/auth-utils';
import type { ApiListResponse } from '@/lib/utils/api-response-handler';
import {
  API_CONFIG,
  EXAM_URLS,
  createExamsApi,
  type ApiScope,
  type ExamSession,
  type ExamSessionListParams,
  type ExamSessionCreatePayload,
  type ExamSessionUpdatePayload,
  type Exam,
  type ExamListParams,
  type ExamCreatePayload,
  type ExamUpdatePayload,
  type BulkExamCreatePayload,
  type Mark,
  type BulkMarkEntry,
  toApiDate,
  withWholeList,
} from '@educard/shared';
import { downloadExport } from '@/lib/download-export';

const examsApi = createExamsApi(apiClient);

/** Reads use the admin endpoint for admins and the employee endpoint for other staff. */
function readScope(): ApiScope {
  return isAdminUser() ? 'admin' : 'employee';
}

// Exam Sessions

export async function fetchExamSessions(
  params?: ExamSessionListParams
): Promise<ApiListResponse<ExamSession>> {
  return examsApi.sessions<ApiListResponse<ExamSession>>(readScope(), params);
}

/** Every exam session matching `params` as an Excel file built by the server. */
export function exportExamSessions(params: ExamSessionListParams): Promise<void> {
  return downloadExport(
    EXAM_URLS.sessionsExport(readScope()),
    params,
    `exam_sessions_${toApiDate(new Date())}.xlsx`
  );
}

/** Every exam matching `params` as an Excel file built by the server. */
export function exportExams(params: ExamListParams): Promise<void> {
  return downloadExport(
    EXAM_URLS.examsExport(readScope()),
    params,
    `exams_${toApiDate(new Date())}.xlsx`
  );
}

export async function fetchExamSession(publicId: string): Promise<ExamSession> {
  const body = await examsApi.session<{ success: boolean; data: ExamSession }>(
    readScope(),
    publicId
  );
  return body.data;
}

export async function createExamSession(data: ExamSessionCreatePayload): Promise<ExamSession> {
  const body = await examsApi.createSession<{ success: boolean; data: ExamSession }>(data);
  return body.data;
}

export async function updateExamSession(
  publicId: string,
  data: ExamSessionUpdatePayload
): Promise<ExamSession> {
  const body = await examsApi.updateSession<{ success: boolean; data: ExamSession }>(
    publicId,
    data
  );
  return body.data;
}

export async function deleteExamSession(publicId: string): Promise<void> {
  await examsApi.removeSession(publicId);
}

export async function reactivateExamSession(publicId: string): Promise<ExamSession> {
  const body = await examsApi.activateSession<{ success: boolean; data: ExamSession }>(publicId);
  return body.data;
}

export async function bulkUpdateExamStatusBySession(
  sessionId: string,
  status: string
): Promise<{ updated_count: number; status: string; session_id: string }> {
  const body = await examsApi.bulkUpdateExamStatus<{
    success: boolean;
    data: { updated_count: number; status: string; session_id: string };
  }>(sessionId, status);
  return body.data;
}

// Exams (Subject + Session combination)

/** Exam list; a page_size above 100 returns every exam (withWholeList). */
export function fetchExams(params?: ExamListParams): Promise<ApiListResponse<Exam>> {
  return withWholeList(params ?? {}, fetchExamsPage);
}

async function fetchExamsPage(params?: ExamListParams): Promise<ApiListResponse<Exam>> {
  return examsApi.exams<ApiListResponse<Exam>>(readScope(), params);
}

export async function fetchExam(publicId: string): Promise<Exam> {
  const body = await examsApi.exam<{ success: boolean; data: Exam }>(readScope(), publicId);
  return body.data;
}

export async function createExam(data: ExamCreatePayload): Promise<Exam> {
  const body = await examsApi.createExam<{ success: boolean; data: Exam }>(data);
  return body.data;
}

export async function bulkCreateExams(data: BulkExamCreatePayload): Promise<Exam[]> {
  const body = await examsApi.bulkCreateExams<{ success: boolean; data: Exam[] }>(data, {
    timeout: API_CONFIG.HEAVY_TIMEOUT,
  });
  return body.data;
}

export async function updateExam(publicId: string, data: ExamUpdatePayload): Promise<Exam> {
  // For status-only updates, use role-based endpoint (teachers can update status)
  const isStatusOnly = Object.keys(data).length === 1 && 'status' in data;
  const scope = isStatusOnly ? readScope() : 'admin';
  const body = await examsApi.updateExam<{ success: boolean; data: Exam }>(scope, publicId, data);
  return body.data;
}

export async function deleteExam(publicId: string): Promise<void> {
  await examsApi.removeExam(publicId);
}

export async function reactivateExam(publicId: string): Promise<Exam> {
  const body = await examsApi.activateExam<{ success: boolean; data: Exam }>(publicId);
  return body.data;
}

// Marks

/**
 * Bulk upsert marks for multiple students in one exam.
 * Available to both Admin and Employee (teachers).
 */
export interface BulkMarkUpsertPayload {
  session_id: string;
  exam_id: string;
  marks: BulkMarkEntry[];
  publish_after_save?: boolean;
}

export interface BulkUpsertPublishSummary {
  marks: Mark[];
  published_exams_count: number;
  already_published_count: number;
  skipped_count: number;
  skipped_reasons: Array<{ exam_id: string; reason: string }>;
}

export async function bulkUpsertMarks(
  data: BulkMarkUpsertPayload
): Promise<{ success: boolean; message: string; data: Mark[] | BulkUpsertPublishSummary }> {
  return examsApi.bulkUpsertMarks(readScope(), data, { timeout: API_CONFIG.HEAVY_TIMEOUT });
}

// Fetch existing marks for a specific exam (by-exam endpoint)

export interface ExamMarkEntry {
  public_id: string;
  student_public_id: string;
  student_name: string;
  student_admission_number: string;
  student_roll_number: string;
  marks_obtained: number | null;
  is_absent: boolean;
}

export async function fetchMarksByExam(
  examId: string
): Promise<{ success: boolean; message: string; data: ExamMarkEntry[] }> {
  return examsApi.marksByExam(examId);
}

// Marks Overview API

export interface MarksOverviewSubject {
  exam_public_id: string;
  subject_public_id: string; // For permission checking
  subject_name: string;
  max_marks: number;
  passing_marks: number;
  status: string;
  is_marks_published: boolean;
  date: string | null;
  // Analytics fields
  total_students: number;
  appeared: number;
  absent: number;
  passed: number;
  failed: number;
  highest_marks: number;
  lowest_marks: number;
  total_marks_obtained: number;
  average_marks: number;
  pass_percentage: number;
}

export interface MarksOverviewStudentMark {
  marks_obtained: number;
  is_absent: boolean;
  max_marks: number;
  passing_marks: number;
  is_pass: boolean;
}

export interface MarksOverviewStudent {
  student_public_id: string;
  student_name: string;
  admission_number: string;
  roll_number: string | null;
  gender: string | null;
  profile_photo_thumbnail: string | null;
  marks?: Record<string, MarksOverviewStudentMark>; // exam_public_id -> marks_info (optional - may not have marks yet)
  summary?: {
    total_max: number;
    total_obtained: number;
    percentage: number;
    is_pass: boolean | null;
  };
}

export interface MarksOverviewResponse {
  session: {
    public_id: string;
    name: string;
    session_type: string;
    start_date: string | null;
    end_date: string | null;
  };
  class_info: {
    public_id: string;
    name: string;
    class_master_name: string;
    section_name: string;
  };
  subjects: MarksOverviewSubject[];
  students: MarksOverviewStudent[];
  stats: {
    total_students: number;
    passed_count: number;
    failed_count: number;
    pass_percentage: number;
  };
  permissions?: {
    is_admin: boolean;
    is_class_teacher: boolean;
    can_edit_all_subjects: boolean;
    can_edit: boolean; // True if user can edit any subjects
    editable_subject_ids: string[] | null; // null = all subjects, [] = view-only
  };
}

export interface MarksOverviewParams {
  session_id: string;
  class_id: string;
}

export async function fetchMarksOverview(
  params: MarksOverviewParams
): Promise<{ success: boolean; message: string; data: MarksOverviewResponse }> {
  // Always the employee endpoint for marks (supports both admin and teacher roles)
  return examsApi.marksOverview(params);
}

// Bulk Save All Marks (for Marks Overview page)

export interface StudentExamMark {
  exam_id: string;
  marks_obtained?: number | null;
  is_absent?: boolean;
}

export interface StudentMarksEntry {
  student_id: string;
  marks: StudentExamMark[];
}

export interface BulkSaveAllMarksPayload {
  session_id: string;
  class_id: string;
  students: StudentMarksEntry[];
  publish_after_save?: boolean;
}

export interface BulkSaveAllMarksResponseData {
  count: number;
  published_exams_count?: number;
  already_published_count?: number;
  skipped_count?: number;
  skipped_reasons?: Array<{ exam_id: string; reason: string }>;
}

export async function bulkSaveAllMarks(
  data: BulkSaveAllMarksPayload
): Promise<{ success: boolean; message: string; data: BulkSaveAllMarksResponseData }> {
  // Always the employee endpoint for marks (supports both admin and teacher roles)
  return examsApi.bulkSaveAllMarks(data);
}

export interface MarksOverviewSessionClassPayload {
  session_id: string;
  class_id: string;
}

export interface PublishAllMarksResponseData {
  published_exams_count: number;
  already_published_count: number;
  skipped_count: number;
  skipped_reasons: Array<{ exam_id: string; reason: string }>;
}

export async function publishAllMarksForClassSession(
  data: MarksOverviewSessionClassPayload
): Promise<{ success: boolean; message: string; data: PublishAllMarksResponseData }> {
  return examsApi.publishAllMarks(data);
}

export interface UnpublishAllMarksResponseData {
  unpublished_exams_count: number;
}

export async function unpublishAllMarksForClassSession(
  data: MarksOverviewSessionClassPayload
): Promise<{ success: boolean; message: string; data: UnpublishAllMarksResponseData }> {
  return examsApi.unpublishAllMarks(data);
}

// ─── Marks Publishing ───────────────────────────────────────────────────────────

export async function publishExamMarks(
  examId: string
): Promise<{ success: boolean; message: string; data: unknown }> {
  return examsApi.publishMarks(examId);
}

export async function unpublishExamMarks(
  examId: string
): Promise<{ success: boolean; message: string; data: unknown }> {
  return examsApi.unpublishMarks(examId);
}

// ─── Exam Notifications ─────────────────────────────────────────────────────────

export async function sendExamScheduleNotification(
  sessionId: string,
  classId: string
): Promise<{ success: boolean; message: string; data: { exam_count: number } }> {
  return examsApi.sendScheduleNotification(sessionId, classId);
}

export async function sendExamResultsNotification(
  sessionId: string,
  classId: string
): Promise<{ success: boolean; message: string; data: { completed_exams: number } }> {
  return examsApi.sendResultsNotification(sessionId, classId);
}

export async function sendExamProgressNotification(
  sessionId: string,
  classId: string
): Promise<{ success: boolean; message: string; data: unknown }> {
  return examsApi.sendProgressNotification(sessionId, classId);
}
