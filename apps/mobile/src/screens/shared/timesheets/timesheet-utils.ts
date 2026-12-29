/**
 * Pure helpers + API calls for the employee timesheet screen.
 * Extracted from my-submissions to keep the screen under the 500-line limit.
 */

import {
  DateFormats,
  createAttendanceApi,
  formatDate,
  toApiDate,
  type TimesheetReviewSummary,
} from '@educard/shared';
import { LEAVE_STATUS, TimesheetStatus } from '@educard/shared/constants';
import { eachDayOfInterval, getDay, isBefore, isSameDay } from 'date-fns';
import { Dimensions } from 'react-native';

import { apiClient } from '@/api/client';
import type {
  AttendanceRecord,
  DayState,
  EmployeeAttendanceResponse,
  HolidayDescription,
  TimesheetStatusResponse,
  WeekRow,
} from '@/features/timesheets/types';

const { width: screenWidth } = Dimensions.get('window');
export const CELL_SIZE = Math.floor((screenWidth - 40) / 7);
export const WEEKDAYS_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

// ─── API ─────────────────────────────────────────────────────────────────────

const attendanceApi = createAttendanceApi(apiClient);

export const getEmployeeAttendance = async (
  fromDate: string,
  toDate: string,
): Promise<EmployeeAttendanceResponse> => {
  const result = await attendanceApi.employee<
    { data: EmployeeAttendanceResponse } | EmployeeAttendanceResponse
  >({ from_date: fromDate, to_date: toDate });
  if ('data' in result && result.data) {
    return result.data as EmployeeAttendanceResponse;
  }
  return result as EmployeeAttendanceResponse;
};

export const checkTimesheetStatus = async (
  weekStart: string,
  weekEnd: string,
): Promise<TimesheetStatusResponse> => {
  const result = await attendanceApi.timesheetStatus<
    { data: TimesheetStatusResponse } | TimesheetStatusResponse
  >({ week_start_date: weekStart, week_end_date: weekEnd });
  if ('data' in result && result.data) {
    return result.data as TimesheetStatusResponse;
  }
  return result as TimesheetStatusResponse;
};

export const bulkSubmitAttendance = (
  payload: Record<string, unknown>,
): Promise<{ message?: string }> => {
  return attendanceApi.bulkSubmit<{ message?: string }>(payload);
};

/** Staff timesheets, a staff member's attendance for a week, and the review of one timesheet, as the server's reply body. */
export const getStaffTimesheets = <T>(
  params: Record<string, string>,
): Promise<T> => attendanceApi.timesheets<T>(params);

/** The approval counts per status, from the server over every matching timesheet. */
export const getTimesheetReviewSummary = async (
  params: Record<string, string>,
): Promise<TimesheetReviewSummary> => {
  const body = await attendanceApi.timesheetSummary<{
    data: TimesheetReviewSummary;
  }>(params);
  return body.data;
};

export const getStaffAttendance = <T>(
  fromDate: string,
  toDate: string,
  userPublicId: string,
): Promise<T> =>
  attendanceApi.employee<T>({
    from_date: fromDate,
    to_date: toDate,
    user: userPublicId,
  });

export const reviewTimesheet = <T>(
  publicId: string,
  submissionStatus: string,
  reviewComments?: string,
): Promise<T> =>
  attendanceApi.reviewTimesheet<T>(publicId, {
    submission_status: submissionStatus,
    review_comments: reviewComments ?? '',
  });

export const returnTimesheetToDraft = (payload: {
  week_start_date: string;
  week_end_date: string;
}): Promise<{ message?: string }> => {
  return attendanceApi.returnToDraft<{ message?: string }>(payload);
};

// ─── Working-day + day-state helpers ──────────────────────────────────────────

/** Determine if a Saturday is a working day based on pattern */
function isSaturdayWorking(date: Date, pattern: string): boolean {
  if (pattern === 'NONE') return true;
  if (pattern === 'ALL') return false;
  const saturdayOfMonth = Math.ceil(date.getDate() / 7);
  if (pattern === 'FIRST_AND_THIRD')
    return saturdayOfMonth !== 1 && saturdayOfMonth !== 3;
  if (pattern === 'SECOND_AND_FOURTH')
    return saturdayOfMonth !== 2 && saturdayOfMonth !== 4;
  return true;
}

export const isWorkingDay = (
  date: Date,
  workingDayPolicy: {
    sunday_off: boolean;
    saturday_off_pattern: string;
  } | null,
  holidaySet: Set<string>,
  exceptionsMap: Map<string, { type: string }>,
): boolean => {
  const dateKey = toApiDate(date);
  const exception = exceptionsMap.get(dateKey);
  if (exception)
    return (
      exception.type === 'FORCE_WORKING' || exception.type === 'force_working'
    );
  if (holidaySet.has(dateKey)) return false;

  const dayOfWeek = getDay(date);
  if (!workingDayPolicy) return dayOfWeek >= 1 && dayOfWeek <= 5;
  if (dayOfWeek === 0) return !workingDayPolicy.sunday_off;
  if (dayOfWeek === 6)
    return isSaturdayWorking(date, workingDayPolicy.saturday_off_pattern);
  return true;
};

/** Derive day state from an attendance record */
function getStateFromRecord(record: AttendanceRecord): DayState {
  if (record.is_leave) {
    return record.leave_status === LEAVE_STATUS.PENDING
      ? 'leave-pending'
      : 'leave-approved';
  }
  if (record.morning_present && record.afternoon_present) return 'present';
  if (record.morning_present || record.afternoon_present) return 'half_day';
  if (record.morning_present === false && record.afternoon_present === false)
    return 'absent';
  return 'none';
}

export const getDayState = (
  date: Date,
  attendanceByDate: Map<string, AttendanceRecord>,
  holidaySet: Set<string>,
  workingDayPolicy: {
    sunday_off: boolean;
    saturday_off_pattern: string;
  } | null,
  exceptionsMap: Map<string, { type: string }>,
): DayState => {
  const dateKey = toApiDate(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const checkDate = new Date(date);
  checkDate.setHours(0, 0, 0, 0);

  if (checkDate > today) return 'future';
  if (
    holidaySet.has(dateKey) ||
    !isWorkingDay(date, workingDayPolicy, holidaySet, exceptionsMap)
  )
    return 'holiday';

  const record = attendanceByDate.get(dateKey);
  if (record) return getStateFromRecord(record);

  return isBefore(checkDate, today) && !isSameDay(checkDate, today)
    ? 'absent'
    : 'none';
};

export const stateColors: Record<
  DayState,
  { bg: string; border: string; text: string }
> = {
  present: { bg: '#dcfce7', border: '#86efac', text: '#166534' },
  absent: { bg: '#fee2e2', border: '#fca5a5', text: '#991b1b' },
  half_day: { bg: '#fef3c7', border: '#fcd34d', text: '#92400e' },
  'leave-approved': { bg: '#ffedd5', border: '#fdba74', text: '#9a3412' },
  'leave-pending': { bg: '#fef9c3', border: '#fde047', text: '#854d0e' },
  holiday: { bg: '#f3e8ff', border: '#d8b4fe', text: '#7c3aed' },
  none: { bg: '#ffffff', border: '#e5e7eb', text: '#374151' },
  future: { bg: '#fafafa', border: '#f3f4f6', text: '#d1d5db' },
};

/** Build week rows from attendance data for a given date range */
export function buildWeekRows(params: {
  weekStart: Date;
  weekEnd: Date;
  attendanceByDate: Map<string, AttendanceRecord>;
  holidayDescriptions: Record<string, HolidayDescription>;
  holidaySet: Set<string>;
  workingDayPolicy: {
    sunday_off: boolean;
    saturday_off_pattern: string;
  } | null;
  exceptionsMap: Map<string, { type: string; reason: string }>;
  defaultPresent: boolean;
  strictLeaveCheck: boolean;
}): WeekRow[] {
  const {
    weekStart,
    weekEnd,
    attendanceByDate,
    holidayDescriptions,
    holidaySet,
    workingDayPolicy,
    exceptionsMap,
    defaultPresent,
    strictLeaveCheck,
  } = params;
  const days = eachDayOfInterval({ start: weekStart, end: weekEnd });
  return days.map(day => {
    const dateKey = toApiDate(day);
    const record = attendanceByDate.get(dateKey);
    const holidayInfo = holidayDescriptions[dateKey];
    const isHoliday =
      holidaySet.has(dateKey) ||
      holidayInfo?.type === 'official_holiday' ||
      holidayInfo?.type === 'holiday' ||
      holidayInfo?.type === 'weekend';
    const isForceWorking = holidayInfo?.type === 'force_working';
    const isLeave = strictLeaveCheck
      ? record?.is_leave &&
        (record?.leave_status === LEAVE_STATUS.APPROVED ||
          record?.leave_status === LEAVE_STATUS.PENDING)
      : record?.is_leave;
    const dayIsWorkingDay = isWorkingDay(
      day,
      workingDayPolicy,
      holidaySet,
      exceptionsMap,
    );

    let locked_reason: WeekRow['locked_reason'];
    if (isHoliday && !isForceWorking) locked_reason = 'holiday';
    else if (isLeave) locked_reason = 'leave';
    else if (!dayIsWorkingDay && !isForceWorking)
      locked_reason = 'non_working_day';

    const morning_present = record?.morning_present ?? defaultPresent;
    const afternoon_present = record?.afternoon_present ?? defaultPresent;

    return {
      date: dateKey,
      dayName: formatDate(day, DateFormats.WEEKDAY_SHORT),
      morning_present,
      afternoon_present,
      locked_reason,
      holiday_name:
        isHoliday && !isForceWorking
          ? holidayInfo?.name || 'Holiday'
          : undefined,
      leave_name: isLeave ? record?.leave_type_name || 'Leave' : undefined,
      is_working_day:
        (dayIsWorkingDay || isForceWorking) &&
        !(isHoliday && !isForceWorking) &&
        !isLeave,
    };
  });
}

/** Check if a day click should be blocked, returns alert info or null */
export function getDayClickBlockReason(
  date: Date,
  state: DayState,
  attendanceByDate: Map<string, AttendanceRecord>,
): { title: string; message: string } | null {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const clickedDate = new Date(date);
  clickedDate.setHours(0, 0, 0, 0);

  if (clickedDate > today)
    return {
      title: 'Cannot Edit',
      message: 'Cannot submit attendance for future dates.',
    };
  if (state === 'holiday')
    return {
      title: 'Holiday',
      message: 'This is a holiday. No attendance required.',
    };
  if (state === 'leave-approved' || state === 'leave-pending')
    return { title: 'On Leave', message: 'You are on leave for this date.' };

  const record = attendanceByDate.get(toApiDate(date));
  const status = record?.approval_status?.toLowerCase();
  if (status === TimesheetStatus.APPROVED)
    return {
      title: 'Cannot Edit',
      message: 'This date has been approved and cannot be modified.',
    };
  if (status === TimesheetStatus.SUBMITTED)
    return {
      title: 'Cannot Edit',
      message:
        'This date has been submitted for approval. Wait for approval or return to draft.',
    };

  return null;
}

/** Toggle a single row's attendance field */
export function toggleRowField(
  rows: WeekRow[],
  date: string,
  field: 'morning_present' | 'afternoon_present',
): WeekRow[] {
  return rows.map(row =>
    row.date === date ? { ...row, [field]: !row[field] } : row,
  );
}
