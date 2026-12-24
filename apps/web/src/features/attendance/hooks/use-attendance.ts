import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCriticalOperation } from '@/providers/critical-operation-provider';
import { toast } from 'sonner';
import { ErrorMessages, QUERY_KEYS, SuccessMessages } from '@/constants';
import { handleMutationError, type MutationOptions } from '@/lib/utils/mutation-utils';
import {
  getEligibleClasses,
  validateAttendanceDate,
  getComprehensiveAttendance,
  bulkMarkAttendance,
  getClassStudentAttendanceCalendar,
  getClassStudentYearlyReport,
} from '../api/attendance-api';
import type { BulkAttendancePayload } from '../types/index';

// Query keys
export const attendanceKeys = {
  all: ['attendance'] as const,
  eligibleClasses: () => [...attendanceKeys.all, 'eligible-classes'] as const,
  studentReportCalendar: (classId: string, userId: string, year: number, month: number) =>
    [...attendanceKeys.all, 'student-report', classId, userId, 'calendar', year, month] as const,
  studentReportYearly: (classId: string, userId: string) =>
    [...attendanceKeys.all, 'student-report', classId, userId, 'yearly'] as const,
  comprehensiveAttendance: (classId: string, date: string) =>
    [...attendanceKeys.all, 'comprehensive', classId, date] as const,
  dateValidation: (classId: string, date: string) =>
    [...attendanceKeys.all, 'validate', classId, date] as const,
};

// Hook to get eligible classes
export const useEligibleClasses = (enabled = true) => {
  return useQuery({
    queryKey: attendanceKeys.eligibleClasses(),
    queryFn: () => getEligibleClasses('attendance'),
    enabled,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

// Hook to get comprehensive attendance data (students + attendance + leaves)
export const useComprehensiveAttendance = (classId: string, date: string, enabled = true) => {
  return useQuery({
    queryKey: attendanceKeys.comprehensiveAttendance(classId, date),
    queryFn: () => getComprehensiveAttendance(classId, date),
    enabled: enabled && !!classId && !!date,
    staleTime: 30 * 1000, // 30 seconds
  });
};

/** One student's month for the staff report; runs once a class and student are picked. */
export const useClassStudentAttendanceCalendar = (
  classId: string,
  userId: string,
  year: number,
  month: number,
  enabled = true
) => {
  return useQuery({
    queryKey: attendanceKeys.studentReportCalendar(classId, userId, year, month),
    queryFn: () => getClassStudentAttendanceCalendar(classId, userId, year, month),
    enabled: enabled && !!classId && !!userId,
  });
};

/** One student's academic-year report for the staff report. */
export const useClassStudentYearlyReport = (classId: string, userId: string, enabled = true) => {
  return useQuery({
    queryKey: attendanceKeys.studentReportYearly(classId, userId),
    queryFn: () => getClassStudentYearlyReport(classId, userId),
    enabled: enabled && !!classId && !!userId,
  });
};

// Hook to validate date
export const useValidateDate = (classId: string, date: string, enabled = true) => {
  return useQuery({
    queryKey: attendanceKeys.dateValidation(classId, date),
    queryFn: () => validateAttendanceDate(classId, date),
    enabled: enabled && !!classId && !!date,
    staleTime: 1 * 60 * 1000, // 1 minute
  });
};

// Hook to bulk mark attendance
export const useBulkMarkAttendance = (options?: MutationOptions) => {
  const queryClient = useQueryClient();
  const { beginCriticalOperation, endCriticalOperation } = useCriticalOperation();

  return useMutation({
    mutationFn: ({ classId, payload }: { classId: string; payload: BulkAttendancePayload }) =>
      bulkMarkAttendance(classId, payload),
    onMutate: () => {
      beginCriticalOperation({
        title: 'Saving attendance',
        description: 'Saving attendance for the whole class...',
      });
    },
    onSuccess: (response, variables) => {
      queryClient.invalidateQueries({
        queryKey: attendanceKeys.comprehensiveAttendance(variables.classId, variables.payload.date),
      });
      // Invalidate dashboard attendance stats so it reflects updated data
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.attendance.dashboardStats });

      // Show success message from API response
      const message = response?.message || SuccessMessages.ATTENDANCE.MARK_SUCCESS;
      toast.success(message);
      options?.onSuccess?.();
    },
    onError: (error: Error) => {
      handleMutationError(error, ErrorMessages.ATTENDANCE.MARK_FAILED, options?.onError);
    },
    onSettled: () => {
      endCriticalOperation();
    },
  });
};
