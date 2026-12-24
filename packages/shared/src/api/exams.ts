/**
 * Exams API: exam sessions, exams and marks, used by web and mobile. Session and exam
 * reads go to the caller's scope and changes to admin; marks, publishing and
 * notifications use the employee endpoints, which admins may also call.
 */

import type { AxiosInstance } from "axios";
import {
  bodyOf,
  type ApiScope,
  type RequestConfig,
  type RequestParams,
} from "./request";

const base = (scope: ApiScope) => `/exams/${scope}`;
const ADMIN = base("admin");
const EMPLOYEE = base("employee");

export const EXAM_URLS = {
  sessions: (scope: ApiScope) => `${base(scope)}/sessions/`,
  session: (scope: ApiScope, id: string) => `${base(scope)}/sessions/${id}/`,
  sessionsExport: (scope: ApiScope) => `${base(scope)}/sessions/export/`,
  activateSession: (id: string) => `${ADMIN}/sessions/${id}/activate/`,
  bulkUpdateExamStatus: (sessionId: string) =>
    `${ADMIN}/sessions/${sessionId}/bulk-update-exam-status/`,
  exams: (scope: ApiScope) => `${base(scope)}/exams/`,
  exam: (scope: ApiScope, id: string) => `${base(scope)}/exams/${id}/`,
  examsExport: (scope: ApiScope) => `${base(scope)}/exams/export/`,
  bulkCreateExams: `${ADMIN}/exams/bulk-create/`,
  activateExam: (id: string) => `${ADMIN}/exams/${id}/activate/`,
  bulkUpsertMarks: (scope: ApiScope) => `${base(scope)}/marks/bulk-upsert/`,
  marksByExam: `${EMPLOYEE}/marks/by-exam/`,
  marksOverview: `${EMPLOYEE}/marks/overview/`,
  bulkSaveAllMarks: `${EMPLOYEE}/marks/bulk-save-all/`,
  publishAllMarks: `${EMPLOYEE}/marks/publish-all/`,
  unpublishAllMarks: `${EMPLOYEE}/marks/unpublish-all/`,
  publishMarks: (examId: string) =>
    `${EMPLOYEE}/exams/${examId}/publish-marks/`,
  unpublishMarks: (examId: string) =>
    `${EMPLOYEE}/exams/${examId}/unpublish-marks/`,
  sessionNotification: (
    sessionId: string,
    kind: "schedule" | "results" | "progress",
  ) => `${EMPLOYEE}/sessions/${sessionId}/send-${kind}-notification/`,
};

export function createExamsApi(client: AxiosInstance) {
  const notify = <T>(
    kind: "schedule" | "results" | "progress",
    sessionId: string,
    classId: string,
  ) =>
    bodyOf<T>(
      client.post(EXAM_URLS.sessionNotification(sessionId, kind), {
        class_id: classId,
      }),
    );

  return {
    sessions: <T>(scope: ApiScope, params?: RequestParams) =>
      bodyOf<T>(client.get(EXAM_URLS.sessions(scope), { params })),
    session: <T>(scope: ApiScope, id: string) =>
      bodyOf<T>(client.get(EXAM_URLS.session(scope, id))),
    createSession: <T>(data: unknown) =>
      bodyOf<T>(client.post(EXAM_URLS.sessions("admin"), data)),
    updateSession: <T>(id: string, data: unknown) =>
      bodyOf<T>(client.patch(EXAM_URLS.session("admin", id), data)),
    removeSession: <T>(id: string) =>
      bodyOf<T>(client.delete(EXAM_URLS.session("admin", id))),
    activateSession: <T>(id: string) =>
      bodyOf<T>(client.post(EXAM_URLS.activateSession(id))),
    bulkUpdateExamStatus: <T>(sessionId: string, status: string) =>
      bodyOf<T>(
        client.post(EXAM_URLS.bulkUpdateExamStatus(sessionId), { status }),
      ),

    exams: <T>(scope: ApiScope, params?: RequestParams) =>
      bodyOf<T>(client.get(EXAM_URLS.exams(scope), { params })),
    exam: <T>(scope: ApiScope, id: string) =>
      bodyOf<T>(client.get(EXAM_URLS.exam(scope, id))),
    createExam: <T>(data: unknown) =>
      bodyOf<T>(client.post(EXAM_URLS.exams("admin"), data)),
    bulkCreateExams: <T>(data: unknown, config?: RequestConfig) =>
      bodyOf<T>(client.post(EXAM_URLS.bulkCreateExams, data, config)),
    /** Teachers may change only an exam's status, through the employee scope. */
    updateExam: <T>(scope: ApiScope, id: string, data: unknown) =>
      bodyOf<T>(client.patch(EXAM_URLS.exam(scope, id), data)),
    removeExam: <T>(id: string) =>
      bodyOf<T>(client.delete(EXAM_URLS.exam("admin", id))),
    activateExam: <T>(id: string) =>
      bodyOf<T>(client.post(EXAM_URLS.activateExam(id))),

    bulkUpsertMarks: <T>(
      scope: ApiScope,
      data: unknown,
      config?: RequestConfig,
    ) => bodyOf<T>(client.post(EXAM_URLS.bulkUpsertMarks(scope), data, config)),
    marksByExam: <T>(examId: string) =>
      bodyOf<T>(
        client.get(EXAM_URLS.marksByExam, { params: { exam_id: examId } }),
      ),
    marksOverview: <T>(params: RequestParams) =>
      bodyOf<T>(client.get(EXAM_URLS.marksOverview, { params })),
    bulkSaveAllMarks: <T>(data: unknown) =>
      bodyOf<T>(client.post(EXAM_URLS.bulkSaveAllMarks, data)),
    publishAllMarks: <T>(data: unknown) =>
      bodyOf<T>(client.post(EXAM_URLS.publishAllMarks, data)),
    unpublishAllMarks: <T>(data: unknown) =>
      bodyOf<T>(client.post(EXAM_URLS.unpublishAllMarks, data)),
    publishMarks: <T>(examId: string) =>
      bodyOf<T>(client.post(EXAM_URLS.publishMarks(examId))),
    unpublishMarks: <T>(examId: string) =>
      bodyOf<T>(client.post(EXAM_URLS.unpublishMarks(examId))),

    sendScheduleNotification: <T>(sessionId: string, classId: string) =>
      notify<T>("schedule", sessionId, classId),
    sendResultsNotification: <T>(sessionId: string, classId: string) =>
      notify<T>("results", sessionId, classId),
    sendProgressNotification: <T>(sessionId: string, classId: string) =>
      notify<T>("progress", sessionId, classId),
  };
}
