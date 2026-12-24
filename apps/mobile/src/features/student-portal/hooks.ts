/**
 * Student Portal — React Query Hooks
 */

import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from '@tanstack/react-query';

import {
  fetchDashboard,
  fetchAttendanceSummary,
  fetchAttendanceCalendar,
  fetchTimetable,
  fetchHomework,
  fetchHomeworkDetail,
  submitHomework,
  fetchExamSessions,
  fetchExamSessionDetail,
  fetchFeeSummary,
  fetchFeePayment,
  fetchFeePayments,
  fetchFeeComponents,
  requestFeeOptIn,
  requestFeeOptOut,
  fetchLeaveBalance,
  fetchLeaveRequests,
} from './api';

/** Student-portal query keys; invalidation matches by prefix, so the values must stay as they are. */
export const studentPortalKeys = {
  dashboard: ['student', 'dashboard'],
  attendance: ['student', 'attendance'],
  attendanceCalendar: (m: number, y: number) => [
    'student',
    'attendance',
    'calendar',
    m,
    y,
  ],
  timetable: (date: string) => ['student', 'timetable', date],
  homeworkAll: ['student', 'homework'],
  homework: (date?: string) => ['student', 'homework', date],
  homeworkDetail: (id: string) => ['student', 'homework', 'detail', id],
  examSessions: ['student', 'exams', 'sessions'],
  examDetail: (id: string) => ['student', 'exams', 'detail', id],
  feeAll: ['student', 'fee'],
  feeSummary: ['student', 'fee', 'summary'],
  feePayments: ['student', 'fee', 'payments'],
  feePayment: (id: string | undefined) => ['student', 'fee', 'payments', id],
  feeComponents: ['student', 'fee', 'components'],
  leaveAll: ['student', 'leave'],
  leaveBalance: ['student', 'leave', 'balance'],
  leaveRequests: ['student', 'leave', 'requests'],
};

export function useStudentDashboard() {
  return useQuery({
    queryKey: studentPortalKeys.dashboard,
    queryFn: fetchDashboard,
    staleTime: 5 * 60_000,
  });
}

export function useAttendanceSummary() {
  return useQuery({
    queryKey: studentPortalKeys.attendance,
    queryFn: fetchAttendanceSummary,
    staleTime: 5 * 60_000,
  });
}

export function useAttendanceCalendar(month: number, year: number) {
  return useQuery({
    queryKey: studentPortalKeys.attendanceCalendar(month, year),
    queryFn: () => fetchAttendanceCalendar(month, year),
    staleTime: 10 * 60_000,
  });
}

/** Dashboard primes this same key; it always re-fetches so the screen shows live data. */
export function useTimetable(date: string) {
  return useQuery({
    queryKey: studentPortalKeys.timetable(date),
    queryFn: () => fetchTimetable(date),
    staleTime: 10 * 60_000,
    refetchOnMount: 'always',
  });
}

export function useStudentHomework(date?: string) {
  return useQuery({
    queryKey: studentPortalKeys.homework(date),
    queryFn: () => fetchHomework(date),
    staleTime: 5 * 60_000,
  });
}

/** Switching between homework keeps the current content until the next loads. */
export function useHomeworkDetail(publicId: string | null) {
  return useQuery({
    queryKey: studentPortalKeys.homeworkDetail(publicId ?? ''),
    queryFn: () => fetchHomeworkDetail(publicId ?? ''),
    enabled: !!publicId,
    placeholderData: keepPreviousData,
  });
}

export function useSubmitHomework() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      publicId,
      data,
    }: {
      publicId: string;
      data: {
        notes?: string;
        file?: { uri: string; name: string; type: string };
      };
    }) => submitHomework(publicId, data),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: studentPortalKeys.homeworkAll }),
  });
}

export function useExamSessions() {
  return useQuery({
    queryKey: studentPortalKeys.examSessions,
    queryFn: fetchExamSessions,
    staleTime: 10 * 60_000,
  });
}

export function useExamSessionDetail(publicId: string | null) {
  return useQuery({
    queryKey: studentPortalKeys.examDetail(publicId ?? ''),
    queryFn: () => fetchExamSessionDetail(publicId ?? ''),
    enabled: !!publicId,
  });
}

export function useFeeSummary() {
  return useQuery({
    queryKey: studentPortalKeys.feeSummary,
    queryFn: fetchFeeSummary,
    staleTime: 0,
  });
}

export function useFeePayments() {
  return useQuery({
    queryKey: studentPortalKeys.feePayments,
    queryFn: fetchFeePayments,
    staleTime: 30_000,
  });
}

/** One payment by public id (a receipt opened from search); idle without an id. */
export function useFeePayment(publicId: string | undefined) {
  return useQuery({
    queryKey: studentPortalKeys.feePayment(publicId),
    queryFn: () => fetchFeePayment(publicId ?? ''),
    enabled: !!publicId,
  });
}

export function useFeeComponents() {
  return useQuery({
    queryKey: studentPortalKeys.feeComponents,
    queryFn: fetchFeeComponents,
    staleTime: 0,
  });
}

export function useFeeOptOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      publicId,
      requestNote,
    }: {
      publicId: string;
      requestNote: string;
    }) => requestFeeOptOut(publicId, requestNote),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: studentPortalKeys.feeAll }),
  });
}

export function useFeeOptIn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      publicId,
      requestNote,
    }: {
      publicId: string;
      requestNote: string;
    }) => requestFeeOptIn(publicId, requestNote),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: studentPortalKeys.feeAll }),
  });
}

export function useLeaveBalance() {
  return useQuery({
    queryKey: studentPortalKeys.leaveBalance,
    queryFn: fetchLeaveBalance,
    staleTime: 5 * 60_000,
  });
}

export function useLeaveRequests() {
  return useQuery({
    queryKey: studentPortalKeys.leaveRequests,
    queryFn: fetchLeaveRequests,
    staleTime: 5 * 60_000,
  });
}
