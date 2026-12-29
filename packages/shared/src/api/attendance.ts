/**
 * Attendance API: student attendance by class, staff attendance and timesheets, calendar
 * exceptions and attendance reports, used by web and mobile.
 */

import type { AxiosInstance } from "axios";
import { bodyOf, type RequestConfig, type RequestParams } from "./request";

const classBase = (classId: string) =>
  `/attendance/class/${classId}/student-attendance/`;
const EMPLOYEE = "/attendance/employee-attendance/";
const TIMESHEETS = "/attendance/timesheet-submission/";
const EXCEPTIONS = "/attendance/calendar-exception/";
const ADMIN_EXCEPTIONS = "/attendance/admin/calendar-exception/";

export const ATTENDANCE_URLS = {
  validateDate: (classId: string) => `${classBase(classId)}validate-date/`,
  byDate: (classId: string) => `${classBase(classId)}by-date/`,
  comprehensive: (classId: string) => `${classBase(classId)}comprehensive/`,
  bulkMark: (classId: string) => `${classBase(classId)}bulk-mark/`,
  studentCalendar: (classId: string, userId: string) =>
    `${classBase(classId)}student/${userId}/calendar/`,
  studentYearly: (classId: string, userId: string) =>
    `${classBase(classId)}student/${userId}/yearly-report/`,
  employee: EMPLOYEE,
  employeeStats: `${EMPLOYEE}stats/`,
  bulkSubmit: `${EMPLOYEE}bulk_submit/`,
  calendarGrid: `${EMPLOYEE}calendar-grid/`,
  monthlySummary: `${EMPLOYEE}monthly-summary/`,
  timesheets: TIMESHEETS,
  timesheet: (id: string) => `${TIMESHEETS}${id}/`,
  timesheetStatus: `${TIMESHEETS}check_status/`,
  returnToDraft: `${TIMESHEETS}return_to_draft/`,
  pendingTimesheets: `${TIMESHEETS}pending/`,
  timesheetSummary: `${TIMESHEETS}summary/`,
  reviewTimesheet: (id: string) => `${TIMESHEETS}${id}/review/`,
  exceptions: EXCEPTIONS,
  exception: (id: string) => `${EXCEPTIONS}${id}/`,
  adminExceptions: ADMIN_EXCEPTIONS,
  adminException: (id: string) => `${ADMIN_EXCEPTIONS}${id}/`,
  dashboardStats: "/attendance/admin/dashboard-stats/",
  studentReport: "/attendance/admin/student-report/",
  classSummary: "/attendance/employee/class-summary/",
};

export function createAttendanceApi(client: AxiosInstance) {
  return {
    validateDate: <T>(classId: string, params: RequestParams) =>
      bodyOf<T>(client.get(ATTENDANCE_URLS.validateDate(classId), { params })),
    byDate: <T>(classId: string, params: RequestParams) =>
      bodyOf<T>(client.get(ATTENDANCE_URLS.byDate(classId), { params })),
    comprehensive: <T>(classId: string, params: RequestParams) =>
      bodyOf<T>(client.get(ATTENDANCE_URLS.comprehensive(classId), { params })),
    bulkMark: <T>(classId: string, data: unknown, config?: RequestConfig) =>
      bodyOf<T>(client.post(ATTENDANCE_URLS.bulkMark(classId), data, config)),
    studentCalendar: <T>(
      classId: string,
      userId: string,
      params: RequestParams,
    ) =>
      bodyOf<T>(
        client.get(ATTENDANCE_URLS.studentCalendar(classId, userId), {
          params,
        }),
      ),
    studentYearly: <T>(classId: string, userId: string) =>
      bodyOf<T>(client.get(ATTENDANCE_URLS.studentYearly(classId, userId))),

    employee: <T>(params: RequestParams, config?: RequestConfig) =>
      bodyOf<T>(client.get(ATTENDANCE_URLS.employee, { ...config, params })),
    employeeStats: <T>(params: RequestParams, config?: RequestConfig) =>
      bodyOf<T>(
        client.get(ATTENDANCE_URLS.employeeStats, { ...config, params }),
      ),
    bulkSubmit: <T>(data: unknown, config?: RequestConfig) =>
      bodyOf<T>(client.post(ATTENDANCE_URLS.bulkSubmit, data, config)),
    calendarGrid: <T>(params: RequestParams) =>
      bodyOf<T>(client.get(ATTENDANCE_URLS.calendarGrid, { params })),
    monthlySummary: <T>(params: RequestParams) =>
      bodyOf<T>(client.get(ATTENDANCE_URLS.monthlySummary, { params })),

    timesheets: <T>(params?: RequestParams) =>
      bodyOf<T>(client.get(ATTENDANCE_URLS.timesheets, { params })),
    timesheet: <T>(id: string) =>
      bodyOf<T>(client.get(ATTENDANCE_URLS.timesheet(id))),
    timesheetStatus: <T>(params: RequestParams) =>
      bodyOf<T>(client.get(ATTENDANCE_URLS.timesheetStatus, { params })),
    returnToDraft: <T>(params: RequestParams) =>
      bodyOf<T>(client.delete(ATTENDANCE_URLS.returnToDraft, { params })),
    pendingTimesheets: <T>() =>
      bodyOf<T>(client.get(ATTENDANCE_URLS.pendingTimesheets)),
    /** The approvals cards: counted on the server over the whole period, any status. */
    timesheetSummary: <T>(params: RequestParams) =>
      bodyOf<T>(client.get(ATTENDANCE_URLS.timesheetSummary, { params })),
    reviewTimesheet: <T>(id: string, data: unknown) =>
      bodyOf<T>(client.post(ATTENDANCE_URLS.reviewTimesheet(id), data)),

    /** Calendar exceptions: reads are open to every signed-in user, changes are admin only. */
    exceptions: <T>(params?: RequestParams) =>
      bodyOf<T>(client.get(ATTENDANCE_URLS.exceptions, { params })),
    exception: <T>(id: string) =>
      bodyOf<T>(client.get(ATTENDANCE_URLS.exception(id))),
    createException: <T>(data: unknown) =>
      bodyOf<T>(client.post(ATTENDANCE_URLS.adminExceptions, data)),
    updateException: <T>(id: string, data: unknown) =>
      bodyOf<T>(client.patch(ATTENDANCE_URLS.adminException(id), data)),
    removeException: <T>(id: string) =>
      bodyOf<T>(client.delete(ATTENDANCE_URLS.adminException(id))),

    dashboardStats: <T>(params?: RequestParams) =>
      bodyOf<T>(client.get(ATTENDANCE_URLS.dashboardStats, { params })),
    studentReport: <T>(params: RequestParams, data: unknown) =>
      bodyOf<T>(client.post(ATTENDANCE_URLS.studentReport, data, { params })),
    classSummary: <T>(params?: RequestParams) =>
      bodyOf<T>(client.get(ATTENDANCE_URLS.classSummary, { params })),
  };
}
