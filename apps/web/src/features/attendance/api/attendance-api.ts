import apiClient from '@/lib/api';
import {
  API_CONFIG,
  createAttendanceApi,
  createClassesApi,
  createHolidaysApi,
  toApiDate,
  type TimesheetReviewSummary,
} from '@educard/shared';
import type {
  AttendancePeriodStats,
  CalendarDay,
  YearlyReport,
} from '@/features/student/attendance/api';
import type { PaginationInfo } from '@/components/ui/data-table';
import type {
  EligibleClass,
  DateValidation,
  AttendanceRecord,
  BulkAttendancePayload,
  ComprehensiveAttendanceRecord,
  EmployeeAttendanceBulkPayload,
  EmployeeAttendanceRecord,
  EmployeeSubmissionConfig,
  CalendarGridResponse,
} from '../types/index';

// Response bodies are unwrapped below exactly as before; their shapes vary by endpoint.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Body = any; // NOSONAR - one alias keeps the lint exception in a single place

const attendanceApi = createAttendanceApi(apiClient);
const classesApi = createClassesApi(apiClient);
const holidaysApi = createHolidaysApi(apiClient);

// Get eligible classes for attendance marking
export const getEligibleClasses = async (purpose = 'attendance'): Promise<EligibleClass[]> => {
  const body = await classesApi.eligible<Body>({ purpose });
  return body.data || body;
};

// Validate if attendance can be marked for a date
export const validateAttendanceDate = async (
  classId: string,
  date: string
): Promise<DateValidation> => {
  const body = await attendanceApi.validateDate<Body>(classId, { date });
  return body.data || body;
};

export const getStudentsForClass = async (classId: string) => {
  const today = toApiDate(new Date());
  const comprehensive = await getComprehensiveAttendance(classId, today);

  return (comprehensive || []).map((s) => ({
    public_id: s.public_id,
    user: {
      public_id: s.public_id,
      first_name: s.first_name,
      last_name: s.last_name,
      email: s.email,
    },
    roll_number: s.roll_number || '',
    admission_number: s.admission_number || '',
    class_assigned: {
      public_id: classId,
      display_name: '',
    },
  }));
};

export const getAttendanceForDate = async (
  classId: string,
  date: string
): Promise<AttendanceRecord[]> => {
  const body = await attendanceApi.byDate<Body>(classId, { date });
  return body.data || body;
};

// Get comprehensive attendance data with leave information (RECOMMENDED)
// This replaces the need for separate student list and attendance calls. Profile photos
// come embedded as Base64 data URIs to save HTTP requests.
export const getComprehensiveAttendance = async (
  classId: string,
  date: string
): Promise<ComprehensiveAttendanceRecord[]> => {
  const body = await attendanceApi.comprehensive<Body>(classId, { date, embed_images: true });
  return body.data || body;
};

export const bulkMarkAttendance = (
  classId: string,
  payload: BulkAttendancePayload
): Promise<{ message: string; data: { failed: number; records: AttendanceRecord[] } }> => {
  return attendanceApi.bulkMark(classId, payload, { timeout: API_CONFIG.HEAVY_TIMEOUT });
};

/** user_public_id is sent as the backend's `user` parameter. */
export const getEmployeeAttendance = async (params: {
  from_date: string;
  to_date: string;
  user_public_id?: string;
}): Promise<{
  records: EmployeeAttendanceRecord[];
  stats: Record<string, number>;
  employee_id: string | null;
  user_info: Record<string, unknown> | null;
  date_range: { from_date: string; to_date: string };
  working_day_policy: {
    sunday_off: boolean;
    saturday_off_pattern: string;
  } | null;
  calendar_exceptions: Array<{
    date: string;
    type: string;
    reason: string;
  }>;
  holiday_descriptions: Record<
    string,
    {
      type: string;
      name: string;
      description: string;
    }
  >;
  pagination: {
    count: number;
    page_size: number;
    current_page: number;
    total_pages: number;
    has_next: boolean;
    has_previous: boolean;
    next_page: number | null;
    previous_page: number | null;
  };
  submission_config?: EmployeeSubmissionConfig;
}> => {
  const apiParams: Record<string, string> = {
    from_date: params.from_date,
    to_date: params.to_date,
  };
  if (params.user_public_id) {
    apiParams.user = params.user_public_id;
  }

  const body = await attendanceApi.employee<Body>(apiParams, { timeout: 60000 });
  const payload = body?.data || body || {};

  return {
    records: payload.records || [],
    stats: payload.stats || {},
    employee_id: payload.employee_id || null,
    user_info: payload.user_info || null,
    date_range: payload.date_range || { from_date: params.from_date, to_date: params.to_date },
    working_day_policy: payload.working_day_policy || null,
    calendar_exceptions: payload.calendar_exceptions || [],
    holiday_descriptions: payload.holiday_descriptions || {},
    pagination: payload.pagination || {
      count: 0,
      page_size: 10,
      current_page: 1,
      total_pages: 0,
      has_next: false,
      has_previous: false,
      next_page: null,
      previous_page: null,
    },
    submission_config: payload.submission_config || {},
  };
};

// Lightweight stats-only endpoint for dashboards (no records/pagination).
export const getEmployeeAttendanceStats = async (params: {
  from_date: string;
  to_date: string;
  user_public_id?: string;
}): Promise<{
  stats: Record<string, number>;
  date_range: { from_date: string; to_date: string };
}> => {
  const apiParams: Record<string, string> = {
    from_date: params.from_date,
    to_date: params.to_date,
  };
  if (params.user_public_id) {
    apiParams.user = params.user_public_id;
  }

  const body = await attendanceApi.employeeStats<Body>(apiParams, { timeout: 60000 });
  const payload = body?.data || body || {};

  return {
    stats: payload.stats || {},
    date_range: payload.date_range || { from_date: params.from_date, to_date: params.to_date },
  };
};

export const bulkSubmitEmployeeAttendance = (
  payload: EmployeeAttendanceBulkPayload & {
    submit_timesheet?: boolean;
    week_start_date?: string;
    week_end_date?: string;
  }
) => {
  return attendanceApi.bulkSubmit<Body>(payload, { timeout: API_CONFIG.HEAVY_TIMEOUT });
};

// Fetch calendar grid data for yearly attendance view
export const fetchCalendarGridData = async (params: {
  user: string;
  year?: number;
}): Promise<CalendarGridResponse> => {
  const body = await attendanceApi.calendarGrid<Body>(params);
  return body.data || body;
};

// Fetch organization holidays for a date range
export const fetchOrganizationHolidays = async (params: {
  from_date: string;
  to_date: string;
}): Promise<{
  holidays: Array<{
    public_id: string;
    start_date: string;
    end_date: string;
    holiday_type: string;
    description: string;
  }>;
}> => {
  const body = await holidaysApi.list<Body>(params);

  const payload = body || {};
  const getHolidaysArray = () => {
    if (Array.isArray(payload.results)) {
      return payload.results;
    }
    if (Array.isArray(payload.data)) {
      return payload.data;
    }
    return [];
  };
  const holidays = getHolidaysArray();

  return { holidays };
};

// Timesheet Submission APIs

export interface TimesheetSubmission {
  public_id: string;
  employee_info: {
    public_id: string;
    username?: string;
    first_name?: string;
    last_name?: string;
    full_name?: string;
    email: string;
    phone?: string;
    gender?: string;
    role?: string;
    organization_role?: {
      id: number;
      name: string;
      code: string;
    } | null;
    employee_id?: string;
  };
  week_start_date: string;
  week_end_date: string;
  submission_status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'RETURNED' | 'REJECTED';
  status_display: string;
  submitted_at: string | null;
  submitted_by_info: {
    public_id: string;
    username?: string;
    first_name?: string;
    last_name?: string;
    full_name?: string;
    email: string;
    phone?: string;
    gender?: string;
    role?: string;
    organization_role?: {
      id: number;
      name: string;
      code: string;
    } | null;
    employee_id?: string;
  } | null;
  reviewed_at: string | null;
  reviewed_by_info: {
    public_id: string;
    username?: string;
    first_name?: string;
    last_name?: string;
    full_name?: string;
    email: string;
    phone?: string;
    gender?: string;
    role?: string;
    organization_role?: {
      id: number;
      name: string;
      code: string;
    } | null;
    employee_id?: string;
  } | null;
  review_comments: string | null;
  total_working_days: number;
  total_present_days: number;
  total_absent_days: number;
  total_half_days: number;
  total_leave_days: number;
  total_holidays: number;
  attendance_percentage: string | number;
  created_at: string;
  updated_at: string;
  created_by_public_id?: string;
  created_by_name?: string;
  updated_by_public_id?: string;
  updated_by_name?: string;
}
// Check timesheet submission status for a specific week; no submission status (or a 404)
// means there is no submission.
export const checkTimesheetStatus = async (params: {
  week_start_date: string;
  week_end_date: string;
}): Promise<{ submission: TimesheetSubmission | null }> => {
  try {
    const body = await attendanceApi.timesheetStatus<Body>(params);
    const data = body.data || body;

    const submission = data.submission || data;

    if (!submission?.submission_status) {
      return { submission: null };
    }

    return { submission };
  } catch (error: unknown) {
    if (error && typeof error === 'object' && 'response' in error) {
      const axiosError = error as { response?: { status: number } };
      if (axiosError.response?.status === 404) {
        return { submission: null };
      }
    }
    throw error;
  }
};

export const returnTimesheetToDraft = (params: {
  week_start_date: string;
  week_end_date: string;
}): Promise<{ message: string }> => {
  return attendanceApi.returnToDraft<{ message: string }>(params);
};

/** Accepts either a plain list (with the count from pagination) or a { results, count } body. */
export const getTimesheetSubmissions = async (params?: {
  view_type?: 'self' | 'staff';
  employee_public_id?: string;
  submission_status?: string;
  week_start_date?: string;
  from_date?: string;
  to_date?: string;
  page?: number;
  page_size?: number;
}): Promise<{
  results: TimesheetSubmission[];
  count: number;
  pagination?: PaginationInfo;
}> => {
  const body = await attendanceApi.timesheets<Body>(params);
  const responseData = body.data || body;

  if (Array.isArray(responseData)) {
    return {
      results: responseData,
      count: body.pagination?.count || responseData.length,
      pagination: body.pagination,
    };
  }

  return responseData;
};

export type { TimesheetReviewSummary };

/** The approvals cards, counted on the server; takes the list's filters (its status is ignored). */
export const getTimesheetReviewSummary = async (
  params: Record<string, string>
): Promise<TimesheetReviewSummary> => {
  const body = await attendanceApi.timesheetSummary<{ data: TimesheetReviewSummary }>(params);
  return body.data;
};

export interface PendingTimesheetWeek {
  week_start_date: string;
  week_end_date: string;
  status: 'NOT_SUBMITTED' | 'DRAFT' | 'RETURNED';
  label: string;
}

// Get the current user's pending timesheet weeks (never-submitted + draft + returned)
export const getPendingTimesheets = async (): Promise<{
  results: PendingTimesheetWeek[];
  pending_count: number;
}> => {
  const body = await attendanceApi.pendingTimesheets<Body>();
  const responseData = body.data || body;
  return {
    results: responseData.results || [],
    pending_count: responseData.pending_count ?? responseData.results?.length ?? 0,
  };
};

export const getTimesheetSubmissionDetail = async (
  submissionId: string
): Promise<TimesheetSubmission> => {
  const body = await attendanceApi.timesheet<Body>(submissionId);
  return body.data || body;
};

// Approve, return or reject a timesheet.
export const reviewTimesheet = async (
  submissionId: string,
  payload: {
    submission_status: 'APPROVED' | 'RETURNED' | 'REJECTED';
    review_comments?: string;
  }
): Promise<{ submission: TimesheetSubmission; message?: string }> => {
  const body = await attendanceApi.reviewTimesheet<Body>(submissionId, payload);
  return { ...(body.data || body), message: body.message };
};

// Monthly attendance summary (NEW - backend calculated)
export interface MonthlyAttendanceData {
  month_name: string;
  month_number: number;
  year: number;
  total_working_days: number;
  total_present: number;
  total_absent: number;
  total_half_days: number;
  total_leaves: number;
  total_holidays: number;
  attendance_percentage: number;
}

export interface MonthlyAttendanceSummary {
  academic_year: string;
  start_date: string;
  end_date: string;
  monthly_data: MonthlyAttendanceData[];
  total_summary: {
    total_working_days: number;
    total_present: number;
    total_absent: number;
    total_half_days: number;
    total_leaves: number;
    total_holidays: number;
    attendance_percentage: number;
  };
  employee_id: string | null;
  user_info: {
    public_id: string;
    first_name: string;
    last_name: string;
    email: string;
  };
}

export const getMonthlyAttendanceSummary = async (params: {
  user: string;
  year?: number;
}): Promise<MonthlyAttendanceSummary> => {
  const body = await attendanceApi.monthlySummary<Body>(params);
  return body.data || body;
};

/**
 * Dashboard attendance stats (admin only)
 * Returns today's student & employee attendance summary.
 */
export interface DashboardAttendanceStats {
  date: string;
  is_holiday: boolean;
  holiday_name: string | null;
  is_working_day: boolean;
  overall_attendance_percentage: number | null;
  students: {
    total_registered: number;
    marked: number;
    present: number;
    absent: number;
    halfday: number;
    attendance_percentage: number | null;
  };
  employees: {
    total_registered: number;
    marked: number;
    present: number;
    absent: number;
    attendance_percentage: number | null;
  };
}

export const getDashboardAttendanceStats = async (): Promise<DashboardAttendanceStats> => {
  const body = await attendanceApi.dashboardStats<Body>();
  return body.data || body;
};

/**
 * Class-wise attendance summary
 * Returns attendance summary per class for the Attendance Summary page.
 * Uses employee endpoint that works for both admins and teachers.
 * - Admins see all classes
 * - Teachers see only their assigned classes
 */
export interface ClassTeacherInfo {
  public_id: string;
  full_name: string;
  email: string;
}

export interface ClassAttendanceSummaryItem {
  public_id: string;
  name: string;
  grade: string;
  section: string;
  total_students: number;
  marked: number;
  present: number;
  absent: number;
  halfday: number;
  unmarked: number;
  submission_status: 'submitted' | 'pending';
  attendance_percentage: number;
  class_teacher: ClassTeacherInfo | null;
  class_teacher_name?: string;
}

export interface ClassAttendanceSummary {
  date: string;
  is_holiday: boolean;
  is_working_day: boolean;
  holiday_name: string | null;
  summary: {
    total_classes: number;
    classes_submitted: number;
    classes_pending: number;
    total_students: number;
    total_marked: number;
  };
  classes: ClassAttendanceSummaryItem[];
  can_send_notifications?: boolean; // Only true for admins
}

/** Uses the employee endpoint, which works for both admins and teachers. */
export const getClassAttendanceSummary = async (date?: string): Promise<ClassAttendanceSummary> => {
  const params = date ? { date } : {};
  const body = await attendanceApi.classSummary<Body>(params);
  return body.data || body;
};

/** The student a staff attendance report is about. */
export interface ReportStudent {
  public_id: string;
  full_name: string;
  roll_number: string;
  admission_number: string | null;
  class_name: string;
}

export interface ClassStudentAttendanceCalendar {
  student: ReportStudent;
  stats: AttendancePeriodStats;
  days: CalendarDay[];
}

export interface ClassStudentYearlyReport extends YearlyReport {
  student: ReportStudent;
}

/** One student's month (totals + each day), for staff; `month` is 1-12. */
export const getClassStudentAttendanceCalendar = async (
  classId: string,
  userId: string,
  year: number,
  month: number
): Promise<ClassStudentAttendanceCalendar> => {
  const body = await attendanceApi.studentCalendar<Body>(classId, userId, { year, month });
  return body.data;
};

/** One student's month-by-month report for the current academic year, for staff. */
export const getClassStudentYearlyReport = async (
  classId: string,
  userId: string
): Promise<ClassStudentYearlyReport> => {
  const body = await attendanceApi.studentYearly<Body>(classId, userId);
  return body.data;
};
