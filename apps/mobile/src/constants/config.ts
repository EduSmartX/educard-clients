/**
 * Application configuration constants (React Native CLI).
 * Env values come from react-native-config (.env files selected via ENVFILE).
 */

import Config from 'react-native-config';
import { Platform } from 'react-native';

// Local-development defaults only (Android emulator host / iOS simulator); real
// builds set API_URL to an https endpoint.
const devFallback =
  Platform.OS === 'android'
    ? 'http://10.0.2.2:8000/api' // NOSONAR - local dev server via the Android emulator host, no TLS
    : 'http://localhost:8000/api'; // NOSONAR - local dev server on the simulator host, no TLS

// API Configuration
export const API_CONFIG = {
  BASE_URL: (Config.API_URL ?? devFallback).trim(),
  TIMEOUT: 60000,
  HEAVY_TIMEOUT: 120000,
  DEFAULT_PAGE_SIZE: 15,
} as const;

/**
 * Resolve a media/attachment path from the backend to a full URL.
 */
export function getMediaUrl(path?: string | null): string | undefined {
  if (!path) {
    return undefined;
  }
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('file://') ||
    path.startsWith('data:')
  ) {
    return path;
  }
  const serverOrigin = API_CONFIG.BASE_URL.replace(/\/api\/?$/, '');
  return `${serverOrigin}${path.startsWith('/') ? '' : '/'}${path}`;
}

// App Info
export const APP_INFO = {
  NAME: 'EduCard',
  VERSION: '1.0.0',
  DESCRIPTION: 'Smart School Management',
} as const;

/**
 * React Query keys that no feature key factory owns (shared ones live in
 * QueryKeys from @educard/shared). Invalidation matches by prefix, so the
 * values must stay as they are.
 */
export const QUERY_KEYS = {
  appInfo: ['app-info'] as const,
  currentAcademicYear: ['current-academic-year'] as const,
  linkedProfiles: ['linked-profiles'] as const,
  manageableUsers: (role: string | undefined) =>
    ['manageable-users', role] as const,
  profile: {
    photoAll: ['profile-photo'] as const,
    photo: (userId: string) => ['profile-photo', userId] as const,
    detailAll: ['user-profile'] as const,
    detail: (userId: string) => ['user-profile', userId] as const,
  },
  studentPicker: (params: object) => ['students', 'picker', params] as const,
  feeStudentFeesInfinite: ['fee', 'student-fees', 'infinite'] as const,
  feeEligibleStudents: (classId: string) =>
    ['fee', 'student-fees', 'eligible-students', classId] as const,
  attendance: {
    dashboardStats: (date: string) =>
      ['attendance', 'dashboard-stats', date] as const,
    report: (classId: string, fromDate: string, toDate: string, page: number) =>
      ['attendance-report', classId, fromDate, toDate, page] as const,
  },
  calendarExceptions: ['calendar-exceptions'] as const,
  leaveClassStudents: (classId: string) =>
    ['leave-balances', 'class-students', classId] as const,
  timesheet: {
    all: ['timesheet'] as const,
    attendance: (fromDate: string, toDate: string) =>
      ['timesheet', 'attendance', fromDate, toDate] as const,
  },
  timesheets: {
    all: ['timesheets'] as const,
    staff: (params: object) => ['timesheets', 'staff', params] as const,
    reviewSummary: (params: object) =>
      ['timesheets', 'summary', params] as const,
    attendanceDetail: (
      employeeId: string | undefined,
      weekStart: string | undefined,
      weekEnd: string | undefined,
    ) =>
      [
        'timesheets',
        'attendance-detail',
        employeeId,
        weekStart,
        weekEnd,
      ] as const,
  },
};
