import { hasRouteRole, ROUTE_ROLES } from '@educard/shared';

import type { MenuTarget } from './nav-targets';
import type { SharedStackParamList } from './types';

export type StackScreenName = keyof SharedStackParamList;

const SIGNED_IN = null;
const {
  ADMIN,
  ADMIN_TEACHER,
  SCHOOL_EMPLOYEE,
  SCHOOL_USER,
  ANNOUNCEMENTS,
  STUDENT,
  STUDENT_PORTAL,
  SEARCH,
  SHIPMENT,
  PLATFORM,
  PLATFORM_ADMIN,
} = ROUTE_ROLES;

/**
 * Who each stack screen is registered for: the backend's role list for the APIs it loads
 * (see ROUTE_ROLES), or SIGNED_IN for every signed-in role. Every screen must be listed.
 */
const SCREEN_ROLES: Record<
  StackScreenName,
  readonly string[] | typeof SIGNED_IN
> = {
  Tabs: SIGNED_IN,
  ChangePassword: SIGNED_IN,
  SecurityQuestions: SIGNED_IN,
  ChangeEmail: SIGNED_IN,
  ChangePhone: SIGNED_IN,
  HelpSupport: SIGNED_IN,
  Profile: SIGNED_IN,
  GlobalSearch: SEARCH,
  Notifications: SIGNED_IN,
  NotificationSettings: SIGNED_IN,
  Announcements: ANNOUNCEMENTS,
  AnnouncementDetail: ANNOUNCEMENTS,
  AnnouncementCreate: ADMIN,
  Subjects: ADMIN_TEACHER,
  SubjectDetail: ADMIN_TEACHER,
  SubjectCreate: ADMIN_TEACHER,
  SubjectEdit: ADMIN_TEACHER,
  Classes: ADMIN_TEACHER,
  ClassDetail: ADMIN_TEACHER,
  ClassCreate: ADMIN,
  ClassEdit: ADMIN,
  Students: ADMIN_TEACHER,
  StudentDetail: ADMIN_TEACHER,
  StudentCreate: ADMIN_TEACHER,
  StudentEdit: ADMIN_TEACHER,
  ClassPasswords: ADMIN_TEACHER,
  Teachers: ADMIN_TEACHER,
  TeacherDetail: ADMIN_TEACHER,
  TeacherCreate: ADMIN,
  TeacherEdit: ADMIN,
  LeaveMyRequests: SCHOOL_EMPLOYEE,
  LeaveApply: SCHOOL_EMPLOYEE,
  LeaveApprovals: ADMIN_TEACHER,
  LeaveAllocations: ADMIN_TEACHER,
  LeaveAllocationCreate: ADMIN,
  LeaveAllocationEdit: ADMIN,
  LeaveManageBalances: ADMIN_TEACHER,
  TimesheetMySubmissions: ADMIN_TEACHER,
  TimesheetApprovals: ADMIN_TEACHER,
  Holidays: SCHOOL_USER,
  ExceptionalWork: SCHOOL_USER,
  Feedback: SCHOOL_USER,
  FeedbackDetail: SCHOOL_USER,
  StoreCatalog: ADMIN,
  StoreCart: ADMIN,
  StoreOrders: ADMIN,
  StoreOrderDetail: ADMIN,
  StoreSetup: ADMIN,
  StoreOrder: ADMIN,
  StoreProductSetup: ADMIN,
  StoreIdCardDesigns: ADMIN,
  ShipmentTracking: SHIPMENT,
  StoreProofs: ADMIN_TEACHER,
  StoreProofReview: ADMIN_TEACHER,
  IdCardReview: ADMIN_TEACHER,
  SwitchProfile: STUDENT,
  SyncProfiles: STUDENT,
  StudentLeave: STUDENT_PORTAL,
  StudentAcademicsTask: STUDENT_PORTAL,
  StudentExamDetail: STUDENT_PORTAL,
  StudentHomeworkDetail: STUDENT_PORTAL,
  Organization: ADMIN,
  Preferences: ADMIN,
  Timetable: ADMIN_TEACHER,
  TimetableTeacher: ADMIN_TEACHER,
  TimetableAssignEntry: ADMIN,
  TimetableSetup: ADMIN,
  TimetableOverrideDay: ADMIN,
  TimetableSlotsEditor: ADMIN,
  HomeworkList: ADMIN_TEACHER,
  HomeworkDetail: ADMIN_TEACHER,
  HomeworkCreate: ADMIN_TEACHER,
  HomeworkEdit: ADMIN_TEACHER,
  HomeworkSubmissions: ADMIN_TEACHER,
  HomeworkReview: ADMIN_TEACHER,
  ExamSessions: SCHOOL_EMPLOYEE,
  ExamDashboard: SCHOOL_EMPLOYEE,
  ExamsList: SCHOOL_EMPLOYEE,
  ExamCreateSession: ADMIN,
  ExamEditSession: ADMIN,
  ExamCreate: ADMIN,
  ExamEnterMarks: ADMIN_TEACHER,
  ExamMarks: ADMIN_TEACHER,
  ExamStudentDetail: ADMIN_TEACHER,
  AttendanceReport: ADMIN_TEACHER,
  AttendanceMark: ADMIN_TEACHER,
  FeeDashboard: ADMIN,
  FeeStructures: ADMIN,
  FeeStructureDetail: ADMIN,
  FeeStructureForm: ADMIN,
  FeeAssignStudent: ADMIN,
  FeePayments: ADMIN,
  FeeStudentFees: ADMIN,
  FeeStudentDetail: ADMIN,
  FeeStudentEdit: ADMIN,
  FeeComponentRequests: ADMIN,
  PlatformSchool: PLATFORM,
  PlatformSchoolData: PLATFORM,
  PlatformSchoolPerson: PLATFORM,
  PlatformSchoolOrders: PLATFORM,
  PlatformSchoolComplaints: PLATFORM,
  PlatformSchoolAgent: PLATFORM,
  PlatformComplaint: PLATFORM,
  PlatformOrder: PLATFORM,
  PlatformOrderLine: PLATFORM,
  PlatformTeam: PLATFORM,
  PlatformStaffEditor: PLATFORM,
  PlatformStaffMember: PLATFORM,
  PlatformAgentSchools: PLATFORM,
  PlatformMyPhoto: PLATFORM,
  PlatformStoreCatalog: PLATFORM_ADMIN,
  PlatformDesignRequests: PLATFORM,
  PlatformReviews: PLATFORM_ADMIN,
  PlatformMasters: PLATFORM_ADMIN,
  PlatformMasterRecords: PLATFORM_ADMIN,
  PlatformMasterRecord: PLATFORM_ADMIN,
};

/**
 * Whether `role` has `screen` registered, so menus never link a screen the role lacks.
 * A bottom-tab target (Settings) belongs to the role's own tabs and is always open.
 */
export function canOpenScreen(
  role: string | null | undefined,
  screen: StackScreenName | MenuTarget,
): boolean {
  if (!(screen in SCREEN_ROLES)) {
    return true;
  }
  const roles = SCREEN_ROLES[screen as StackScreenName];
  return roles === SIGNED_IN || hasRouteRole(role, roles);
}
