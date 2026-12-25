import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/constants';
import { getAttendanceSummary, getAttendanceCalendar, getYearlyReport } from './api';

export function useAttendanceSummary() {
  return useQuery({
    queryKey: QUERY_KEYS.studentPortal.attendanceSummary,
    queryFn: getAttendanceSummary,
  });
}

export function useAttendanceCalendar(year: number, month: number) {
  return useQuery({
    queryKey: QUERY_KEYS.studentPortal.attendanceCalendar(year, month),
    queryFn: () => getAttendanceCalendar(year, month),
  });
}

export function useYearlyReport() {
  return useQuery({
    queryKey: QUERY_KEYS.studentPortal.attendanceYearly,
    queryFn: getYearlyReport,
  });
}
