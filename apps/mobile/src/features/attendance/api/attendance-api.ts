import { createAttendanceApi, createClassesApi } from '@educard/shared';

import { apiClient } from '@/api/client';

const attendanceApi = createAttendanceApi(apiClient);
const classesApi = createClassesApi(apiClient);

// API Response wrapper type
interface ApiResponse<T> {
  data: T;
  message?: string;
  success?: boolean;
}

/**
 * Dashboard Attendance Stats Types
 */
export interface AttendanceCategorySummary {
  total_registered: number;
  marked: number;
  present: number;
  absent: number;
  halfday?: number;
  attendance_percentage: number | null;
}

export interface DashboardAttendanceStats {
  date: string;
  is_working_day: boolean;
  is_holiday: boolean;
  holiday_name: string | null;
  reason?: string | null;
  overall_attendance_percentage: number | null;
  students: AttendanceCategorySummary;
  employees: AttendanceCategorySummary;
}

/**
 * Get dashboard attendance stats for admin
 */
export const getDashboardAttendanceStats =
  async (): Promise<DashboardAttendanceStats> => {
    const body =
      await attendanceApi.dashboardStats<
        ApiResponse<DashboardAttendanceStats>
      >();
    return body.data;
  };

// ============== MARK ATTENDANCE TYPES ==============

export interface EligibleClass {
  public_id: string;
  class_master: {
    public_id: string;
    name: string;
    display_order: number;
  };
  name: string;
  display_name: string;
  class_teacher: {
    public_id: string;
    user: {
      first_name: string;
      last_name: string;
      email: string;
    };
  } | null;
  capacity: number;
  student_count: number;
  info: string;
}

export interface DateValidation {
  is_working_day: boolean;
  date: string;
  reason: string | null;
}

export type AttendanceStatus =
  | 'PRESENT'
  | 'ABSENT'
  | 'HALF_DAY_FIRST'
  | 'HALF_DAY_SECOND'
  | 'LEAVE'
  | 'HOLIDAY';

export interface ComprehensiveAttendanceRecord {
  // Student information
  public_id: string;
  first_name: string;
  last_name: string;
  email: string;
  roll_number: string | null;
  admission_number: string | null;
  gender: string;
  profile_photo_thumbnail: string | null;

  // Attendance information
  attendance_public_id: string | null;
  morning_present: boolean | null;
  afternoon_present: boolean | null;
  attendance_status: AttendanceStatus | null;
  attendance_remarks: string | null;

  // Leave information
  leave_status: 'approved' | 'pending' | null;
  leave_type: string | null;
  leave_reason: string | null;
  leave_start_date: string | null;
  leave_end_date: string | null;
}

export interface BulkAttendancePayload {
  date: string;
  period: 'morning' | 'afternoon' | 'full_day';
  attendance_records: {
    user: string;
    morning_present: boolean;
    afternoon_present: boolean;
    remarks?: string;
  }[];
}

// ============== MARK ATTENDANCE API ==============

/**
 * Get eligible classes for attendance marking
 */
export const getEligibleClasses = async (
  purpose = 'attendance',
): Promise<EligibleClass[]> => {
  const data = await classesApi.eligible<
    ApiResponse<EligibleClass[]> | EligibleClass[]
  >({ purpose });
  return 'data' in data ? data.data : data;
};

/**
 * Validate if attendance can be marked for a date
 */
export const validateAttendanceDate = async (
  classId: string,
  date: string,
): Promise<DateValidation> => {
  const data = await attendanceApi.validateDate<
    ApiResponse<DateValidation> | DateValidation
  >(classId, { date });
  return 'data' in data ? data.data : data;
};

/**
 * Get comprehensive attendance data with student + attendance + leave info
 */
export const getComprehensiveAttendance = async (
  classId: string,
  date: string,
): Promise<ComprehensiveAttendanceRecord[]> => {
  const data = await attendanceApi.comprehensive<
    | ApiResponse<ComprehensiveAttendanceRecord[]>
    | ComprehensiveAttendanceRecord[]
  >(classId, { date, embed_images: true });
  return 'data' in data ? data.data : data;
};

/**
 * Bulk mark student attendance
 */
export const bulkMarkAttendance = async (
  classId: string,
  payload: BulkAttendancePayload,
): Promise<{ message: string }> => {
  return attendanceApi.bulkMark<{ message: string }>(classId, payload);
};
