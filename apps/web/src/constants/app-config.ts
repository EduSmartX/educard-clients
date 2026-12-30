import { FeeQueryKeys } from '@educard/shared';

// App Configuration
export const APP_NAME = import.meta.env.VITE_APP_NAME || 'EduCard';
export const COMPANY_NAME = import.meta.env.VITE_COMPANY_NAME || 'EduCard';
export const APP_VERSION = import.meta.env.VITE_APP_VERSION || '1.0.0';
// Required: vite.config.ts stops a build without it, so no build can fall back to another site's API.
export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '';
/** The backend's origin (API_BASE_URL without "/api"), for media paths. */
export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

// Mobile app store links (each badge is hidden until its URL is set)
export const PLAY_STORE_URL = import.meta.env.VITE_PLAY_STORE_URL || '';
export const APP_STORE_URL = import.meta.env.VITE_APP_STORE_URL || '';

// Pagination
export const DEFAULT_PAGE_SIZE = 25;
export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
export const MAX_PAGE_SIZE = 100;

// File Upload
export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
export const ALLOWED_DOCUMENT_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

/**
 * React Query keys for keys with no shared (QueryKeys) or feature factory. The values are the
 * keys the screens already used; a prefix (e.g. `exams.sessionsAll`) refreshes every key below it.
 */
export const QUERY_KEYS = {
  auth: {
    validateToken: (token: unknown) => ['validateToken', token] as const,
  },
  appInfo: ['app-info'] as const,
  academicYear: {
    list: ['academic-years'] as const,
    single: ['academic-year'] as const,
    current: ['current-academic-year'] as const,
  },
  profile: {
    me: ['user-profile', 'me'] as const,
    photo: ['profile-photo', 'me'] as const,
    userInfo: (userId: unknown) => ['user-info', userId] as const,
  },
  students: {
    detail: (id: unknown) => ['students', id] as const,
  },
  teachers: {
    detail: (id: unknown) => ['teachers', id] as const,
  },
  classes: {
    listAll: ['classes', 'all'] as const,
    detail: (id: unknown) => ['classes', id] as const,
  },
  subjects: {
    detail: (id: unknown) => ['subjects', id] as const,
    masters: (params: unknown) => ['subject-masters', params] as const,
  },
  managedClasses: {
    classes: (userId: unknown) => ['managed-classes', userId] as const,
    subjects: (userId: unknown) => ['managed-classes-subjects', userId] as const,
  },
  exams: {
    sessionsAll: ['exam-sessions'] as const,
    sessions: (filters?: unknown) => ['exam-sessions', filters],
    session: (id?: string) => ['exam-session', id],
    all: (filters?: unknown) => ['exams', filters],
    detail: (id?: string) => ['exam', id],
    marksAll: ['marks'] as const,
    marksByExam: (examId: unknown) => ['marks-by-exam', examId] as const,
    marksOverviewAll: ['marks-overview'] as const,
    marksOverview: (params: unknown) => ['marks-overview', params] as const,
    studentsForMarks: (classId: unknown) => ['students-for-marks', classId] as const,
  },
  attendance: {
    dashboardStats: ['dashboard', 'attendance-stats'] as const,
    classSummary: (date: unknown) => ['class-attendance-summary', date] as const,
    calendarGrid: (userId: unknown, year: unknown) => ['calendar-grid', userId, year] as const,
    monthlySummary: (userId: unknown, year: unknown) =>
      ['monthly-attendance-summary', userId, year] as const,
    reportMonthly: (userId: unknown, startDate: unknown, endDate: unknown, viewType: unknown) =>
      ['attendance-report-monthly', userId, startDate, endDate, viewType] as const,
    employeeAll: ['employee-attendance'] as const,
    employee: (options: unknown) => ['employee-attendance', options] as const,
    employeeWeek: (userId: unknown, weekStart: unknown, weekEnd: unknown) =>
      ['employee-attendance', userId, weekStart, weekEnd] as const,
    employeeStats: (options: unknown) => ['employee-attendance-stats', options] as const,
  },
  timesheet: {
    all: ['timesheet'] as const,
    attendanceAll: ['timesheet', 'attendance'] as const,
    attendance: (fromDate: unknown, toDate: unknown) =>
      ['timesheet', 'attendance', fromDate, toDate] as const,
    status: ['timesheet-status'] as const,
    submissionsAll: ['timesheet-submissions'] as const,
    submissions: (filters: unknown) => ['timesheet-submissions', filters] as const,
    pendingSubmissions: ['timesheet-submissions', 'pending'] as const,
    reviewSummary: (filters: unknown) => ['timesheet-submissions', 'summary', filters] as const,
    leaveConflict: (fromDate: unknown, toDate: unknown) =>
      ['timesheet-submissions', 'leave-conflict', fromDate, toDate] as const,
  },
  calendarExceptions: {
    all: ['calendar-exceptions'] as const,
    page: (page: unknown, pageSize: unknown, filters: unknown) =>
      ['calendar-exceptions', page, pageSize, filters] as const,
  },
  holidays: {
    range: (fromDate: unknown, toDate: unknown) => ['holidays', fromDate, toDate] as const,
    calendar: ['holiday-calendar'] as const,
    workingDayPolicy: ['working-day-policy'] as const,
  },
  fee: {
    paymentsSummary: (filters: unknown) => [FeeQueryKeys.PAYMENTS, 'summary', filters] as const,
    paymentsRecent: (filters: unknown) => [FeeQueryKeys.PAYMENTS, 'recent', filters] as const,
  },
  store: {
    proofsAll: ['store', 'proofs'] as const,
  },
  /** The student portal (`/student/*`), signed in as a student or their parent. */
  studentPortal: {
    all: ['student'] as const,
    attendanceSummary: ['student', 'attendance', 'summary'] as const,
    attendanceCalendar: (year: unknown, month: unknown) =>
      ['student', 'attendance', 'calendar', year, month] as const,
    attendanceYearly: ['student', 'attendance', 'yearly-report'] as const,
    examSessions: ['student', 'exams', 'sessions'] as const,
    examDetail: (publicId: unknown) => ['student', 'exams', 'detail', publicId] as const,
    feeAll: ['student', 'fee'] as const,
    feeSummary: ['student', 'fee', 'summary'] as const,
    feePayments: ['student', 'fee', 'payments'] as const,
    feePayment: (publicId: unknown) => ['student', 'fee', 'payment', publicId] as const,
    feeComponents: ['student', 'fee', 'components'] as const,
    homeworkAll: ['student', 'homework'] as const,
    homeworkList: (date: unknown) => ['student', 'homework', 'list', date] as const,
    homeworkDetail: (publicId: unknown) => ['student', 'homework', 'detail', publicId] as const,
    leaveAll: ['student', 'leave'] as const,
    leaveBalance: ['student', 'leave', 'balance'] as const,
    leaveRequests: ['student', 'leave', 'requests'] as const,
    timetable: (date: unknown) => ['student', 'timetable', date] as const,
  },
  // Leave
  leave: {
    reviewsAll: ['leave-request-reviews'] as const,
    reviews: (filters?: unknown) => ['leave-request-reviews', filters],
    requestsAll: ['leave-requests'] as const,
    myRequests: (params: unknown) => ['leave-requests', 'my', params] as const,
    userRequests: (userId: unknown, params: unknown) =>
      ['leave-requests', 'user', userId, params] as const,
    request: (id: unknown) => ['leave-request', id] as const,
    requestWithDeleted: (id: unknown, isDeleted: unknown) =>
      ['leave-request', id, isDeleted] as const,
    balancesAll: ['leave-balances'] as const,
    myBalances: ['leave-balances', 'my'] as const,
    myBalanceSummary: ['leave-balances', 'my', 'summary'] as const,
    myBalanceList: (params: unknown) => ['leave-balances', 'my', params] as const,
    userBalanceSummary: (userId: unknown) => ['leave-balances', 'user', userId, 'summary'] as const,
    userBalanceList: (userId: unknown, params: unknown) =>
      ['leave-balances', 'user', userId, params] as const,
    balance: (id: unknown) => ['leave-balance', id] as const,
    userBalancesAll: ['user-leave-balances'] as const,
    userBalances: (userId?: string | number) => ['user-leave-balances', userId],
    allocationsAll: ['leave-allocations'] as const,
    allocations: (
      search: unknown,
      filters: unknown,
      page: unknown,
      pageSize: unknown,
      readOnly: unknown
    ) => ['leave-allocations', search, filters, page, pageSize, readOnly] as const,
    allocation: (id: unknown) => ['leave-allocation', id] as const,
    userAllocationsAll: ['user-leave-allocations'] as const,
    userAllocations: (userId?: string | number) => ['user-leave-allocations', userId],
    types: ['leave-types'],
    teacherContext: ['leave', 'teacher-context'],
  },
  // Users & Classes (for leave management)
  users: {
    /** One key per filter, always holding the parsed user list (useManageableUsers). */
    manageable: (userRole?: string, staffOnly = false) =>
      ['manageable-users', userRole ?? null, staffOnly] as const,
  },
  classesForLeave: {
    forReviews: (userRole?: string, isAdmin?: boolean, context?: unknown) => [
      'classes-list-for-reviews',
      userRole,
      isAdmin,
      context,
    ],
    forBalances: (userRole?: string, isAdmin?: boolean, context?: unknown) => [
      'classes-list-for-balances',
      userRole,
      isAdmin,
      context,
    ],
    students: (classId?: string | number) => ['class-students', classId],
  },
  organization: {
    detail: (id: unknown) => ['organization', id] as const,
    preferencesAll: ['organization-preferences'] as const,
    preferencesGrouped: ['organization-preferences', 'grouped'] as const,
    preferencesByCategory: (category: unknown) => ['organization-preferences', category] as const,
    preference: (id: unknown) => ['organization-preference', id] as const,
    roles: ['organization-roles'] as const,
    staffUsers: ['organization-users', 'staff'] as const,
    supervisorUsers: ['organization-users', 'supervisors'] as const,
  },
} as const;

// Screens shown instead of a blank page (server unreachable, page error, new release)
export const APP_ERROR_TEXT = {
  unreachableTitle: 'Cannot reach EduCard',
  unreachableMessage: 'Check your internet connection and try again. You are still signed in.',
  pageErrorTitle: 'This page could not be shown',
  pageErrorMessage: 'Something went wrong while showing this page. Please try again.',
  updateTitle: 'A new version of EduCard is available',
  updateMessage: 'Reload to continue with the latest version.',
  unknownRoleTitle: 'Your account is not set up for this app yet',
  unknownRoleMessage: 'Please contact your school to get access.',
  retry: 'Try again',
  reload: 'Reload',
  logOut: 'Log out',
} as const;

/**
 * Browser storage names used by the web app (the mobile app uses the shared
 * STORAGE_KEYS). Changing a value signs people out or loses the stored item.
 */
export const STORAGE_KEYS = {
  USER: 'user',
  ORGANIZATION: 'organization',
  LOGOUT_EVENT: 'logout-event',
  SIGNED_OUT_NOTICE: 'signed-out-notice',
  RELOADED_FOR_UPDATE: 'reloaded-for-update',
} as const;

// Routes
export const ROUTES = {
  HOME: '/',
  /** Public page a card's verification QR opens (the backend builds the same link). */
  VERIFY_ID_CARD: '/verify/:token',
  AUTH: {
    LOGIN: '/auth/login',
    SIGNUP: '/auth/signup',
    REGISTRATION_SUCCESS: '/auth/registration-success',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    VERIFY_EMAIL: '/auth/verify-email',
    ORGANIZATION_NOT_APPROVED: '/auth/organization-not-approved',
    SELECT_PROFILE: '/auth/select-profile',
  },
  // Common routes (role-agnostic)
  ORGANIZATION: '/organization',
  SET_NEW_PASSWORD: '/set-new-password',
  /** Global search results (?q=…&tab=…), for school and console users alike. */
  SEARCH: '/search',
  /** The inbox (?open=<id> opens one entry, as push notifications link it). */
  NOTIFICATIONS: '/notifications',
  NOTIFICATION_SETTINGS: '/notifications/settings',
  STUDENTS: '/students',
  STUDENTS_NEW: '/students/new',
  STUDENTS_VIEW: '/students/:id',
  STUDENTS_EDIT: '/students/:id/edit',
  /** Admin / class teacher: step through a class checking each student's ID card. */
  ID_CARD_REVIEW: '/id-card-review',
  /** Admin / class teacher: students' temporary passwords for a class. */
  CLASS_PASSWORDS: '/class-passwords',
  TEACHERS: '/teachers',
  TEACHERS_NEW: '/teachers/new',
  TEACHERS_VIEW: '/teachers/:id',
  TEACHERS_EDIT: '/teachers/:id/edit',
  CLASSES: '/classes',
  CLASSES_NEW: '/classes/new',
  CLASSES_VIEW: '/classes/:id',
  CLASSES_EDIT: '/classes/:id/edit',
  SUBJECTS: '/subjects',
  SUBJECTS_NEW: '/subjects/new',
  SUBJECTS_VIEW: '/subjects/:id',
  SUBJECTS_EDIT: '/subjects/:id/edit',
  EXAMS: '/exams',
  EXAMS_SCHEDULE: '/exams/schedule',
  EXAM_SESSIONS: '/exams/sessions',
  EXAM_SESSIONS_NEW: '/exams/sessions/new',
  EXAM_SESSIONS_VIEW: '/exams/sessions/:id',
  EXAM_SESSIONS_EDIT: '/exams/sessions/:id/edit',
  EXAMS_LIST: '/exams/list',
  EXAMS_STATUS_CONTROL: '/exams/status-control',
  EXAMS_NEW: '/exams/new',
  EXAMS_BULK_CREATE: '/exams/bulk-create',
  EXAMS_VIEW: '/exams/:id',
  EXAMS_EDIT: '/exams/:id/edit',
  MARKS: '/exams/marks',
  MARKS_OVERVIEW: '/exams/marks/overview',
  MARKS_ENTRY: '/exams/marks/entry',
  ALLOCATIONS: '/allocations',
  CALENDAR: '/calendar',
  ANALYTICS: '/analytics',
  ATTENDANCE: {
    MARK: '/attendance/mark',
    STUDENTS: '/attendance/students',
    STAFF: '/attendance/staff',
    SUMMARY: '/attendance/summary',
    REPORT: '/attendance/report',
    TIMESHEET: '/attendance/timesheet',
    TIMESHEET_SUBMIT: '/attendance/timesheet/submit',
    TIMESHEET_APPROVALS: '/attendance/timesheet/approvals',
  },
  LEAVE: {
    DASHBOARD: '/leave/dashboard',
    // One person's leave dashboard (reviewers); build links with the user's public id.
    USER_DASHBOARD: '/leave/dashboard/:userId',
    REQUESTS: '/leave/requests',
    REVIEWS: '/leave/reviews',
    BALANCES: '/leave/balances',
    ALLOCATIONS: '/leave/allocations',
  },
  HOLIDAYS: '/holidays',
  PREFERENCES: '/preferences',
  FEEDBACK: '/feedback',
  FEEDBACK_DETAIL: '/feedback/:id',
  STORE: {
    CATALOG: '/store',
    CART: '/store/cart',
    // One product's order page; build links with storeOrderPath(publicId).
    ORDER: '/store/order/:productId',
    ORDERS: '/store/orders',
    SETUP: '/store/setup',
    // One product's setup & publish page; build links with storeProductSetupPath(publicId).
    PRODUCT_SETUP: '/store/setup/products/:productId',
    // Designed ID cards the school approves before EduCard prints (email links land on PROOF).
    PROOFS: '/store/proofs',
    PROOF: '/store/proofs/:proofId',
    // Send the school's own ID card artwork to EduCard (optional ?product=<school product id>,
    // or ?edit=<request id> to change one already sent).
    ID_CARD_UPLOAD: '/store/setup/id-cards/upload',
    // One design request: progress, sample cards to approve, history (email links land here).
    ID_CARD_REQUEST: '/store/setup/id-cards/requests/:requestId',
    // Path printed into shipment QR codes by the backend ({FRONTEND_URL}/track/<token>).
    TRACK: '/track/:token',
  },
  EXCEPTIONAL_WORK: '/exceptional-work',
  TIMETABLE: '/timetable',
  TIMETABLE_SETUP: '/timetable/setup',
  TIMETABLE_VIEW: '/timetable/view',
  TIMETABLE_OVERRIDES: '/timetable/overrides',
  // Homework
  HOMEWORK: '/homework',
  HOMEWORK_NEW: '/homework/new',
  HOMEWORK_SUBMISSIONS: '/homework/submissions',
  HOMEWORK_SUBMISSION_REVIEW: '/homework/:homeworkId/submissions/:submissionId/review',
  HOMEWORK_VIEW: '/homework/:id',
  HOMEWORK_EDIT: '/homework/:id/edit',
  // Announcements
  ANNOUNCEMENTS: '/announcements',
  ANNOUNCEMENTS_EMAIL: '/announcements/email',
  ANNOUNCEMENTS_SMS: '/announcements/sms',
  ANNOUNCEMENT_DETAIL: '/announcements/:id',
  // Fee Management
  FEES: {
    DASHBOARD: '/fees',
    STRUCTURES: '/fees/structures',
    STRUCTURES_NEW: '/fees/structures/new',
    STRUCTURES_VIEW: '/fees/structures/:id',
    STRUCTURES_EDIT: '/fees/structures/:id/edit',
    STUDENT_FEES: '/fees/students',
    COMPONENT_REQUESTS: '/fees/students/component-requests',
    STUDENT_FEES_VIEW: '/fees/students/:id',
    STUDENT_FEES_EDIT: '/fees/students/:id/edit',
    PAYMENTS: '/fees/payments',
    PAYMENT_NEW: '/fees/payments/new',
    PAYMENT_NEW_FOR_STUDENT: '/fees/students/:id/payment/new',
  },
  // Role-specific routes
  ADMIN: {
    DASHBOARD: '/admin/dashboard',
    ORGANIZATION: '/admin/organization',
    STUDENTS: '/admin/students',
    TEACHERS: '/admin/teachers',
    CLASSES: '/admin/classes',
    SUBJECTS: '/admin/subjects',
    ALLOCATIONS: '/admin/allocations',
    CALENDAR: '/admin/calendar',
    ANALYTICS: '/admin/analytics',
    SETTINGS: '/admin/settings',
    ATTENDANCE: {
      STUDENTS: '/admin/attendance/students',
      STAFF: '/admin/attendance/staff',
      REPORT: '/admin/attendance/report',
      APPROVALS: '/admin/attendance/approvals',
    },
    LEAVE: {
      REQUESTS: '/admin/leave/requests',
      REVIEWS: '/admin/leave/reviews',
      BALANCES: '/admin/leave/balances',
      ALLOCATIONS: '/admin/leave/allocations',
    },
    HOLIDAYS: '/admin/holidays',
    EXCEPTIONAL_WORK: '/admin/exceptional-work',
    PREFERENCES: '/admin/preferences',
    HOMEWORK: {
      LIST: '/homework',
      NEW: '/homework/new',
      VIEW: '/homework/:id',
      EDIT: '/homework/:id/edit',
    },
  },
  EMPLOYEE: {
    DASHBOARD: '/employee/dashboard',
    ANNOUNCEMENTS: '/employee/announcements',
    ANNOUNCEMENT_DETAIL: '/employee/announcements/:id',
    MY_CLASSES: '/employee/classes',
    MY_STUDENTS: '/employee/students',
    HOLIDAYS: '/employee/holidays',
    EXCEPTIONAL_WORK: '/employee/exceptional-work',
    TEACHERS: '/employee/teachers',
    TEACHERS_VIEW: '/employee/teachers/:id',
    CLASSES: '/employee/classes-list',
    ATTENDANCE: {
      MARK: '/employee/attendance/mark',
      SUMMARY: '/employee/attendance/summary',
      REPORT: '/employee/attendance/report',
      TIMESHEET: '/employee/attendance/timesheet',
      SUBMIT: '/employee/attendance/submit',
      APPROVALS: '/employee/attendance/approvals',
    },
    LEAVE: {
      DASHBOARD: '/employee/leave/dashboard',
      APPLY: '/employee/leave/apply',
      HISTORY: '/employee/leave/history',
      BALANCE: '/employee/leave/balance',
      REVIEWS: '/employee/leave/reviews',
      ALLOCATIONS: '/employee/leave/allocations',
      MANAGE_BALANCE: '/employee/leave/manage-balance',
    },
    HOMEWORK: {
      LIST: '/homework',
      NEW: '/homework/new',
      VIEW: '/homework/:id',
      EDIT: '/homework/:id/edit',
      SUBMISSIONS: '/homework/submissions',
      SUBMISSION_REVIEW: '/homework/:homeworkId/submissions/:submissionId/review',
    },
    PROFILE: '/profile',
  },
  TEACHER: {
    MY_CLASSES: '/teacher/classes',
    ATTENDANCE: '/teacher/attendance',
    LEAVE: '/teacher/leave',
  },
  PARENT: {
    DASHBOARD: '/parent/dashboard',
    MY_CHILDREN: '/parent/children',
    ATTENDANCE: '/parent/attendance',
    HOLIDAYS: '/parent/holidays',
    EXCEPTIONAL_WORK: '/parent/exceptional-work',
    LEAVE: {
      APPLY: '/parent/leave/apply',
      HISTORY: '/parent/leave/history',
    },
    PROFILE: '/profile',
    SWITCH_PROFILE: '/parent/switch-profile',
  },
  // EduCard platform console (EduCard admins and agents)
  PLATFORM: {
    DASHBOARD: '/platform/dashboard',
    ORGANIZATIONS: '/platform/organizations',
    ORGANIZATION: '/platform/organizations/:id',
    SCHOOL_ADMIN: '/platform/school-admins/:id',
    STAFF: '/platform/staff',
    STAFF_NEW: '/platform/staff/new',
    STAFF_MEMBER: '/platform/staff/:id',
    MASTERS: '/platform/masters',
    MASTER_NEW: '/platform/masters/:masterKey/new',
    MASTER_RECORD: '/platform/masters/:masterKey/:recordId',
    FEEDBACK: '/platform/feedback',
    FEEDBACK_TICKET: '/platform/feedback/:ticketId',
    CATALOG: '/platform/store/catalog',
    PRODUCT_NEW: '/platform/store/products/new',
    PRODUCT: '/platform/store/products/:id',
    DESIGN_NEW: '/platform/store/designs/new',
    DESIGN: '/platform/store/designs/:id',
    // Schools' own ID card artwork (email links land on DESIGN_REQUEST). Admins find the
    // list as a catalog tab; agents, who have no catalog, at DESIGN_REQUESTS.
    DESIGN_REQUESTS: '/platform/store/design-requests',
    DESIGN_REQUEST: '/platform/store/design-requests/:id',
    ORDERS: '/platform/store/orders',
    ORDER: '/platform/store/orders/:id',
    ORDER_LINE: '/platform/store/orders/:id/lines/:itemId',
    SHIPMENT_LABEL: '/platform/store/shipments/:id/label',
    BACKGROUND_TASKS: '/platform/background-tasks',
    REVIEWS: '/platform/reviews',
  },
  STUDENT: {
    DASHBOARD: '/student/dashboard',
    ATTENDANCE: '/student/attendance',
    EXAMS: '/student/exams',
    EXAM_SESSION_DETAIL: '/student/exams/:publicId',
    FEE: '/student/fee',
    FEE_COMPONENTS: '/student/fee/components',
    TIMETABLE: '/student/timetable',
    HOMEWORK: '/student/homework',
    HOMEWORK_DETAIL: '/student/homework/:publicId',
    LEAVE: '/student/leave',
    ANNOUNCEMENTS: '/student/announcements',
    ANNOUNCEMENT_DETAIL: '/student/announcements/:id',
    HOLIDAYS: '/student/holidays',
    EXCEPTIONAL_WORK: '/student/exceptional-work',
  },
  PROFILE: '/profile',
} as const;
