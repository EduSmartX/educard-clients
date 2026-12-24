/**
 * Exams API — Role-based Admin and Employee endpoints
 *
 * NOTE: Types are now imported directly from @educard/shared
 * This ensures type consistency between Web and Mobile.
 *
 * Permission model:
 * - Admin: Full CRUD on sessions, exams, marks
 * - Employee (Teacher):
 *   - Read sessions/exams
 *   - Class Teacher: Can view and edit ALL subject marks for their class
 *   - Subject Teacher: Can view ALL marks but only edit their assigned subjects
 */

import {
  createExamsApi,
  type ExamSession,
  type Exam,
  type Mark,
  type MarksOverviewResponse,
  type BulkMarkEntry,
  type ExamSessionCreatePayload,
  type ExamCreatePayload,
  type BulkSaveAllMarksPayload,
} from '@educard/shared';

import { apiClient } from '@/api/client';
import { roleScope } from '@/api/shared-api-utils';

const examsApi = createExamsApi(apiClient);

interface ListResponse<T> {
  success: boolean;
  data: T[];
  pagination?: {
    total_count: number;
    page: number;
    page_size: number;
    total_pages: number;
  };
}

interface DetailResponse<T> {
  success: boolean;
  data: T;
}

// Sessions — Queries
export async function fetchExamSessions(
  params?: Record<string, unknown>,
  userRole?: string | null,
): Promise<{ data: ExamSession[]; pagination?: unknown }> {
  const body = await examsApi.sessions<ListResponse<ExamSession>>(
    roleScope(userRole),
    params,
  );
  return { data: body.data, pagination: body.pagination };
}

export async function fetchExamSession(
  id: string,
  userRole?: string | null,
): Promise<ExamSession> {
  const body = await examsApi.session<DetailResponse<ExamSession>>(
    roleScope(userRole),
    id,
  );
  return body.data;
}

// Sessions — Mutations (Admin only)
export async function createExamSession(
  data: ExamSessionCreatePayload,
): Promise<ExamSession> {
  const body = await examsApi.createSession<DetailResponse<ExamSession>>(data);
  return body.data;
}

export async function updateExamSession(
  publicId: string,
  data: Partial<ExamSessionCreatePayload>,
): Promise<ExamSession> {
  const body = await examsApi.updateSession<DetailResponse<ExamSession>>(
    publicId,
    data,
  );
  return body.data;
}

export async function deleteExamSession(publicId: string): Promise<void> {
  await examsApi.removeSession(publicId);
}

// Exams — Queries
export async function fetchExams(
  params?: Record<string, unknown>,
  userRole?: string | null,
): Promise<{ data: Exam[]; pagination?: unknown }> {
  const body = await examsApi.exams<ListResponse<Exam>>(
    roleScope(userRole),
    params,
  );
  return { data: body.data, pagination: body.pagination };
}

export async function fetchExam(
  id: string,
  userRole?: string | null,
): Promise<Exam> {
  const body = await examsApi.exam<DetailResponse<Exam>>(
    roleScope(userRole),
    id,
  );
  return body.data;
}

// Exams — Mutations (Admin only)
export async function createExam(data: ExamCreatePayload): Promise<Exam> {
  const body = await examsApi.createExam<DetailResponse<Exam>>(data);
  return body.data;
}

export async function updateExam(
  publicId: string,
  data: Partial<ExamCreatePayload>,
  userRole?: string | null,
): Promise<Exam> {
  const body = await examsApi.updateExam<DetailResponse<Exam>>(
    roleScope(userRole),
    publicId,
    data,
  );
  return body.data;
}

export async function deleteExam(publicId: string): Promise<void> {
  await examsApi.removeExam(publicId);
}

// Marks — Always uses employee endpoint (supports both admin and teacher roles)
export async function bulkUpsertMarks(data: {
  session_id: string;
  exam_id: string;
  marks: BulkMarkEntry[];
  publish_after_save?: boolean;
}): Promise<Mark[]> {
  const body = await examsApi.bulkUpsertMarks<{
    success: boolean;
    data: Mark[];
  }>('employee', data);
  return body.data;
}

export async function fetchMarksOverview(params: {
  session_id: string;
  class_id: string;
}): Promise<MarksOverviewResponse> {
  const body = await examsApi.marksOverview<{
    success: boolean;
    data: MarksOverviewResponse;
  }>(params);
  return body.data;
}

// Bulk Save All Marks (for Marks Overview page)
export async function bulkSaveAllMarks(
  data: BulkSaveAllMarksPayload,
): Promise<{ count: number }> {
  const body = await examsApi.bulkSaveAllMarks<{
    success: boolean;
    data: { count: number };
  }>(data);
  return body.data;
}

// Fetch marks for a specific exam (for marks entry)
export async function fetchExamMarks(examId: string): Promise<Mark[]> {
  const body = await examsApi.marksByExam<{ success: boolean; data: Mark[] }>(
    examId,
  );
  return body.data;
}

// ─── Marks Publishing ───────────────────────────────────────────────────────────

export async function publishExamMarks(
  examId: string,
): Promise<{ success: boolean; message: string; data: unknown }> {
  return examsApi.publishMarks(examId);
}

export async function unpublishExamMarks(
  examId: string,
): Promise<{ success: boolean; message: string; data: unknown }> {
  return examsApi.unpublishMarks(examId);
}

// ─── Exam Notifications ─────────────────────────────────────────────────────────

export async function sendExamScheduleNotification(
  sessionId: string,
  classId: string,
): Promise<{
  success: boolean;
  message: string;
  data: { exam_count: number };
}> {
  return examsApi.sendScheduleNotification(sessionId, classId);
}

export async function sendExamResultsNotification(
  sessionId: string,
  classId: string,
): Promise<{
  success: boolean;
  message: string;
  data: { completed_exams: number };
}> {
  return examsApi.sendResultsNotification(sessionId, classId);
}

export async function sendExamProgressNotification(
  sessionId: string,
  classId: string,
): Promise<{ success: boolean; message: string; data: unknown }> {
  return examsApi.sendProgressNotification(sessionId, classId);
}
