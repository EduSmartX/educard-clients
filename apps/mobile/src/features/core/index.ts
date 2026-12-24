/**
 * Core Feature — Barrel Exports
 */

export {
  getCoreClasses,
  getCoreSubjects,
  getRoleTypes,
  getDepartments,
  getSupervisors,
  getLeaveTypes,
  suggestPhotoCrop,
  uploadProfilePhoto,
  validateProfilePhoto,
} from './api/master-api';

// Re-export shared master types
export type {
  CoreClass,
  CoreSubject,
  RoleType,
  Department,
  Supervisor,
  LeaveType,
  MasterListResponse,
} from '@educard/shared';

export {
  useCoreClasses,
  useCoreSubjects,
  useRoleTypes,
  useDepartments,
  useSupervisors,
  useLeaveTypes,
  useCurrentAcademicYear,
  useAcademicYearBounds,
} from './hooks/use-master-data';
