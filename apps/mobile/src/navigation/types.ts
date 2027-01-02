import type { SchoolPersonResource, SchoolResource } from '@educard/shared';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type {
  CompositeNavigationProp,
  NavigatorScreenParams,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { ProfileSummary } from '@/api/auth';

export type RootStackParamList = {
  Auth: undefined;
  /** Optionally straight to a screen, e.g. from a scanned shipment QR. */
  Main: NavigatorScreenParams<SharedStackParamList> | undefined;
  ForcePasswordChange: undefined;
  /** A scanned shipment QR (app link); opens signed in or not. */
  ShipmentLink: { token: string };
};

export type AuthStackParamList = {
  Login: undefined;
  Signup: undefined;
  ForgotPassword: undefined;
  VerifyOtp: { identifier?: string } | undefined;
  ResetPassword: { identifier?: string; otp?: string } | undefined;
  ProfileSelect: { selectionToken: string; profiles: ProfileSummary[] };
};

export type MainTabParamList = {
  AdminHome: undefined;
  EmployeeHome: undefined;
  ParentHome: undefined;
};

// Admin and employee share the same visible tab set.
export type AdminTabParamList = {
  Dashboard: undefined;
  /** Teachers' Manage tab; the school admin finds the same tiles on Admin. */
  Management: undefined;
  MyWork: undefined;
  /** School admin only: ordering, ID cards and store setup. */
  Store: undefined;
  Admin: undefined;
  Settings: undefined;
};

/**
 * EduCard company users (platform console). Engineers only get Complaints and Settings.
 * `filter` opens a list on one quick filter (e.g. from a dashboard card).
 */
export type PlatformTabParamList = {
  PlatformDashboard: undefined;
  PlatformManage: undefined;
  PlatformSchools: { filter?: string } | undefined;
  PlatformComplaints: { filter?: string } | undefined;
  PlatformOrders: undefined;
  Settings: undefined;
};

export type ParentTabParamList = {
  Dashboard: undefined;
  Academics: undefined;
  Attendance: undefined;
  /** `receipt`: a payment's public id whose receipt opens on arrival (from search). */
  Fees: { receipt?: string } | undefined;
  Settings: undefined;
};

/**
 * Shared native-stack that wraps the role tabs. The first screen ("Tabs") hosts
 * the role-based bottom tabs; the remaining routes are shared screens pushed on
 * top (reachable from any tab). Add new shared routes here as they are ported.
 */
export type SharedStackParamList = {
  Tabs:
    | NavigatorScreenParams<PlatformTabParamList>
    | NavigatorScreenParams<ParentTabParamList>
    | undefined;
  // EduCard platform console
  PlatformSchool: { id: string };
  PlatformSchoolData: { id: string; name: string; resource: SchoolResource };
  /** A teacher's or student's view-only profile, opened from the school's list. */
  PlatformSchoolPerson: {
    organization: string;
    resource: SchoolPersonResource;
    id: string;
    name: string;
  };
  /** The orders / complaints lists, opened from a school and filtered to it. */
  PlatformSchoolOrders: { id: string; name: string };
  PlatformSchoolComplaints: { id: string; name: string };
  PlatformSchoolAgent: { id: string };
  PlatformComplaint: { id: string };
  PlatformOrder: { id: string };
  PlatformOrderLine: { orderId: string; itemId: number };
  PlatformTeam: undefined;
  PlatformStaffEditor: { id?: string } | undefined;
  /** A staff member's view-only page (Edit opens the editor). */
  PlatformStaffMember: { id: string };
  /** The schools one agent looks after, opened from their page. */
  PlatformAgentSchools: { agent: string; name: string };
  /** The store catalog, view only (EduCard admins). */
  PlatformStoreCatalog: undefined;
  /** The ID card artwork an agent's schools uploaded, view only (admins: a catalog tab). */
  PlatformDesignRequests: undefined;
  /** Review moderation (EduCard admins): approve or hide what the public pages show. */
  PlatformReviews: undefined;
  /** Master data (EduCard admins): every master table, then one master's records. */
  PlatformMasters: undefined;
  PlatformMasterRecords: { masterKey: string };
  /** Add (no recordId) or edit one master record. */
  PlatformMasterRecord: { masterKey: string; recordId?: string };
  /** An EduCard staff member's own profile picture. */
  PlatformMyPhoto: undefined;
  /** Global search: the user's school (school roles) or the platform (EduCard staff). */
  GlobalSearch: undefined;
  /** `openId`: an inbox entry to highlight (a tapped push with no screen of its own). */
  Notifications: { openId?: string } | undefined;
  NotificationSettings: undefined;
  Announcements: undefined;
  AnnouncementCreate: undefined;
  AnnouncementDetail: { publicId: string };
  Subjects: { class_id?: string; class_name?: string } | undefined;
  SubjectDetail: { id: string; is_deleted?: string };
  SubjectCreate: undefined;
  SubjectEdit: { id: string };
  Classes: undefined;
  ClassDetail: { id: string; is_deleted?: string };
  ClassCreate: undefined;
  ClassEdit: { id: string };
  Students: { class_id?: string; class_name?: string } | undefined;
  StudentDetail: { id: string; is_deleted?: string };
  StudentCreate: undefined;
  StudentEdit: { id: string };
  ClassPasswords: { class_id?: string } | undefined;
  Teachers: undefined;
  TeacherDetail: { id: string; is_deleted?: string; thumbnail?: string };
  TeacherCreate: undefined;
  TeacherEdit: { id: string };
  LeaveMyRequests: undefined;
  LeaveApply: undefined;
  LeaveApprovals: undefined;
  LeaveAllocations: undefined;
  LeaveAllocationCreate: undefined;
  LeaveAllocationEdit: { id: string };
  LeaveManageBalances: undefined;
  TimesheetMySubmissions: undefined;
  TimesheetApprovals: undefined;
  Holidays: undefined;
  ChangeEmail: { mode?: string; from?: string } | undefined;
  ChangePhone: { mode?: string; from?: string } | undefined;
  ChangePassword: undefined;
  SecurityQuestions: undefined;
  HelpSupport: undefined;
  Feedback: undefined;
  FeedbackDetail: { id: string };
  StoreCatalog: undefined;
  StoreCart: undefined;
  StoreOrders: undefined;
  StoreOrderDetail: { orderId: string };
  StoreSetup: undefined;
  StoreOrder: { productId: string };
  StoreProductSetup: { productId: string };
  /** Pick an EduCard ID card template or upload the school's own. */
  StoreIdCardDesigns: undefined;
  ShipmentTracking: { token: string };
  /** ID card proofs the school admin / class teacher approves. */
  StoreProofs: undefined;
  StoreProofReview: { proofId: string };
  /** Step through a class's students and check each ID card. */
  IdCardReview: { classId?: string; studentId?: string } | undefined;
  Profile: undefined;
  SwitchProfile: undefined;
  SyncProfiles: undefined;
  StudentLeave: undefined;
  StudentAcademicsTask: {
    task: 'timetable' | 'homework' | 'exams' | 'marks';
  };
  Organization: undefined;
  Preferences: undefined;
  Timetable: { classId?: string } | undefined;
  /** `teacherId`: the teacher's user public id to open on (from search). */
  TimetableTeacher: { teacherId?: string } | undefined;
  TimetableAssignEntry: {
    slotId: string;
    dayOfWeek: string;
    classId: string;
    entryId?: string;
    subjectId?: string;
    slotLabel?: string;
    className?: string;
  };
  TimetableSetup: { classId?: string } | undefined;
  TimetableOverrideDay: { classId?: string } | undefined;
  TimetableSlotsEditor: { groupId: string; groupName: string };
  HomeworkList: undefined;
  HomeworkDetail: { id: string };
  HomeworkCreate:
    | { class?: string; date?: string; subject?: string }
    | undefined;
  HomeworkEdit: { id: string };
  HomeworkSubmissions: { homework_id: string };
  HomeworkReview: {
    homework_id: string;
    submission_id: string;
    index?: string;
    total?: string;
  };
  ExamSessions: undefined;
  ExamDashboard: { sessionId: string; sessionName?: string };
  ExamCreateSession: undefined;
  ExamEditSession: { sessionId: string };
  ExamsList: { sessionId: string; sessionName?: string };
  ExamCreate: { sessionId?: string } | undefined;
  ExamEnterMarks: {
    examId: string;
    sessionId: string;
    classId: string;
    subjectName?: string;
    className?: string;
    maxMarks?: string;
    viewOnly?: string;
  };
  ExamMarks: {
    sessionId: string;
    classId?: string;
    className?: string;
    examId?: string;
    examName?: string;
    sessionName?: string;
  };
  ExamStudentDetail: {
    studentId: string;
    sessionId: string;
    classId: string;
    studentName?: string;
  };
  AttendanceReport: undefined;
  /** `classId`: the class to open on (from search), if the user may mark it. */
  AttendanceMark: { classId?: string } | undefined;
  FeeDashboard: undefined;
  FeeStructures: undefined;
  FeeStructureDetail: { id: string };
  FeeStructureForm: { id?: string } | undefined;
  FeeAssignStudent:
    | {
        class_id?: string;
        class_public_id?: string;
        student_id?: string;
        structure_id?: string;
      }
    | undefined;
  FeePayments: { highlight?: string } | undefined;
  FeeStudentFees:
    | { fee_structure_public_id?: string; class_public_id?: string }
    | undefined;
  FeeStudentDetail: { id: string };
  FeeStudentEdit: { id: string };
  FeeComponentRequests: undefined;
  StudentExamDetail: { id: string; mode?: string };
  StudentHomeworkDetail: { id: string; date?: string };
  ExceptionalWork: undefined;
};

/** Navigation prop for a tab screen that can also reach shared-stack routes. */
export type AdminTabNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<AdminTabParamList>,
  NativeStackNavigationProp<SharedStackParamList>
>;

export type PlatformTabNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<PlatformTabParamList>,
  NativeStackNavigationProp<SharedStackParamList>
>;

export type ParentTabNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<ParentTabParamList>,
  NativeStackNavigationProp<SharedStackParamList>
>;

export type SharedStackNavigation =
  NativeStackNavigationProp<SharedStackParamList>;
