/**
 * API Query Keys
 * Centralized query keys for React Query / TanStack Query
 * Shared across Web, iOS, and Android
 */

export const QueryKeys = {
  // Authentication
  AUTH: {
    USER: ["auth", "user"] as const,
    SESSION: ["auth", "session"] as const,
  },

  // Students
  STUDENTS: {
    ALL: ["students"] as const,
    LISTS: () => ["students", "list"] as const,
    LIST: (params?: object) => ["students", "list", params] as const,
    INFINITE: (params?: object) => ["students", "infinite", params] as const,
    DETAILS: () => ["students", "detail"] as const,
    DETAIL: (id: string) => ["students", "detail", id] as const,
    ACTIVE: ["students", "active"] as const,
    DELETED: ["students", "deleted"] as const,
    PASSWORD_STATUS: (classId: string) =>
      ["students", "password-status", classId] as const,
  },

  // Teachers
  TEACHERS: {
    ALL: ["teachers"] as const,
    LISTS: () => ["teachers", "list"] as const,
    LIST: (params?: object) => ["teachers", "list", params] as const,
    INFINITE: (params?: object) => ["teachers", "infinite", params] as const,
    DETAILS: () => ["teachers", "detail"] as const,
    DETAIL: (id: string) => ["teachers", "detail", id] as const,
    ACTIVE: ["teachers", "active"] as const,
    DELETED: ["teachers", "deleted"] as const,
  },

  // Classes
  CLASSES: {
    ALL: ["classes"] as const,
    LISTS: () => ["classes", "list"] as const,
    LIST: (params?: object) => ["classes", "list", params] as const,
    INFINITE: (params?: object) => ["classes", "infinite", params] as const,
    DETAILS: () => ["classes", "detail"] as const,
    DETAIL: (id: string) => ["classes", "detail", id] as const,
    ACTIVE: ["classes", "active"] as const,
    DELETED: ["classes", "deleted"] as const,
    ELIGIBLE: (purpose?: string) => ["classes", "eligible", purpose] as const,
  },

  // Subjects
  SUBJECTS: {
    ALL: ["subjects"] as const,
    LISTS: () => ["subjects", "list"] as const,
    LIST: (params?: object) => ["subjects", "list", params] as const,
    INFINITE: (params?: object) => ["subjects", "infinite", params] as const,
    BY_CLASS: (classId: string) => ["subjects", "byClass", classId] as const,
    DETAILS: () => ["subjects", "detail"] as const,
    DETAIL: (id: string) => ["subjects", "detail", id] as const,
    ACTIVE: ["subjects", "active"] as const,
    DELETED: ["subjects", "deleted"] as const,
    CORE: ["subjects", "core"] as const,
  },

  // Attendance
  ATTENDANCE: {
    ALL: ["attendance"] as const,
    LIST: (params?: object) => ["attendance", "list", params] as const,
    BY_DATE: (date: string, classId?: string) =>
      ["attendance", "date", date, classId] as const,
    BY_STUDENT: (studentId: string, params?: object) =>
      ["attendance", "student", studentId, params] as const,
    VALIDATE_DATE: (date: string) => ["attendance", "validate", date] as const,
    STAFF: {
      MY_ATTENDANCE: ["attendance", "staff", "my"] as const,
      LIST: (params?: object) =>
        ["attendance", "staff", "list", params] as const,
    },
    TIMESHEET: {
      LIST: (params?: object) =>
        ["attendance", "timesheet", "list", params] as const,
      DETAIL: (id: string) =>
        ["attendance", "timesheet", "detail", id] as const,
    },
  },

  // Holidays
  HOLIDAYS: {
    ALL: ["holidays"] as const,
    LIST: (params?: object) => ["holidays", "list", params] as const,
    DETAIL: (id: string) => ["holidays", "detail", id] as const,
    CALENDAR: (year?: number, month?: number) =>
      ["holidays", "calendar", year, month] as const,
  },

  // Organization
  ORGANIZATION: {
    DETAILS: ["organization", "details"] as const,
    PREFERENCES: ["organization", "preferences"] as const,
    STATS: ["organization", "stats"] as const,
    PROFILE: ["organization", "profile"] as const,
  },

  // Users
  USERS: {
    ALL: ["users"] as const,
    LIST: (params?: object) => ["users", "list", params] as const,
    DETAIL: (id: string) => ["users", "detail", id] as const,
    PROFILE: ["users", "profile"] as const,
    MANAGEABLE: ["users", "manageable"] as const,
  },

  // Leave
  LEAVE: {
    ALLOCATIONS: {
      ALL: ["leave", "allocations"] as const,
      LIST: (params?: object) =>
        ["leave", "allocations", "list", params] as const,
      DETAIL: (id: string) => ["leave", "allocations", "detail", id] as const,
      FOR_USER: (userId: string) =>
        ["leave", "allocations", "user", userId] as const,
    },
    BALANCES: {
      ALL: ["leave", "balances"] as const,
      LIST: (params?: object) => ["leave", "balances", "list", params] as const,
      SUMMARY: ["leave", "balances", "summary"] as const,
      MY_BALANCE: ["leave", "balances", "my"] as const,
      USER_BALANCE: (userId: string) =>
        ["leave", "balances", "user", userId] as const,
    },
    REQUESTS: {
      ALL: ["leave", "requests"] as const,
      LIST: (params?: object) => ["leave", "requests", "list", params] as const,
      DETAIL: (id: string) => ["leave", "requests", "detail", id] as const,
      MY_REQUESTS: ["leave", "requests", "my"] as const,
    },
    REVIEWS: {
      ALL: ["leave", "reviews"] as const,
      LIST: (params?: object) => ["leave", "reviews", "list", params] as const,
      PENDING: ["leave", "reviews", "pending"] as const,
    },
    TYPES: {
      ALL: ["leave", "types"] as const,
      LIST: (params?: object) => ["leave", "types", "list", params] as const,
    },
  },

  // Exams
  EXAMS: {
    SESSIONS: {
      ALL: ["exams", "sessions"] as const,
      LIST: (params?: object) => ["exams", "sessions", "list", params] as const,
      DETAIL: (id: string) => ["exams", "sessions", "detail", id] as const,
    },
    EXAMS: {
      ALL: ["exams"] as const,
      LIST: (params?: object) => ["exams", "list", params] as const,
      DETAIL: (id: string) => ["exams", "detail", id] as const,
    },
    MARKS: {
      LIST: (params?: object) => ["exams", "marks", "list", params] as const,
      BY_EXAM: (examId: string) => ["exams", "marks", "exam", examId] as const,
      BY_STUDENT: (studentId: string) =>
        ["exams", "marks", "student", studentId] as const,
    },
  },

  // Timetable
  TIMETABLE: {
    GROUPS: {
      ALL: ["timetable", "groups"] as const,
      LIST: (params?: object) =>
        ["timetable", "groups", "list", params] as const,
      DETAIL: (id: string) => ["timetable", "groups", "detail", id] as const,
    },
    SLOTS: {
      ALL: ["timetable", "slots"] as const,
      LIST: (params?: object) =>
        ["timetable", "slots", "list", params] as const,
      BY_GROUP: (groupId: string) =>
        ["timetable", "slots", "group", groupId] as const,
    },
    ENTRIES: {
      ALL: ["timetable", "entries"] as const,
      LIST: (params?: object) =>
        ["timetable", "entries", "list", params] as const,
      BY_CLASS: (classId: string) =>
        ["timetable", "entries", "class", classId] as const,
      BY_TEACHER: (teacherId: string) =>
        ["timetable", "entries", "teacher", teacherId] as const,
    },
  },

  // Fee Management
  FEE: {
    ALL: ["fee"] as const,
    STRUCTURES: {
      ALL: ["fee", "structures"] as const,
      LIST: (params?: object) => ["fee", "structures", "list", params] as const,
      INFINITE: (params?: object) =>
        ["fee", "structures", "infinite", params] as const,
      DETAIL: (id: string) => ["fee", "structures", "detail", id] as const,
    },
    STUDENT_FEES: {
      ALL: ["fee", "student-fees"] as const,
      LIST: (params?: object) =>
        ["fee", "student-fees", "list", params] as const,
      INFINITE: (params?: object) =>
        ["fee", "student-fees", "infinite", params] as const,
      DETAIL: (id: string) => ["fee", "student-fees", "detail", id] as const,
    },
    PAYMENTS: {
      ALL: ["fee", "payments"] as const,
      LIST: (params?: object) => ["fee", "payments", "list", params] as const,
      INFINITE: (params?: object) =>
        ["fee", "payments", "infinite", params] as const,
      DETAIL: (id: string) => ["fee", "payments", "detail", id] as const,
    },
    DASHBOARD: ["fee", "dashboard"] as const,
    DEFAULTERS: (params?: object) => ["fee", "defaulters", params] as const,
    PARENT: {
      ALL: ["fee", "parent"] as const,
      LIST: ["fee", "parent", "list"] as const,
      DETAIL: (id: string) => ["fee", "parent", "detail", id] as const,
      PAYMENTS: (id: string) => ["fee", "parent", "payments", id] as const,
    },
  },

  // Core/Master data
  CORE: {
    SUBJECTS: ["core", "subjects"] as const,
    CLASSES: ["core", "classes"] as const,
    DESIGNATIONS: ["core", "designations"] as const,
    DEPARTMENTS: ["core", "departments"] as const,
    LEAVE_TYPES: ["core", "leave-types"] as const,
    ROLE_TYPES: ["core", "role-types"] as const,
    SUPERVISORS: ["core", "supervisors"] as const,
  },

  // Attachments
  ATTACHMENTS: {
    MY_PHOTO: ["attachments", "photo", "my"] as const,
    USER_PHOTO: (userId: string) =>
      ["attachments", "photo", "user", userId] as const,
    ORG_BRANDING: (type: string) => ["attachments", "branding", type] as const,
  },

  // Student Portal (self-service pages under /student/*)
  STUDENT_PORTAL: {
    DASHBOARD: ["student-portal", "dashboard"] as const,
    ANNOUNCEMENTS_LIST: ["student-portal", "announcements", "list"] as const,
    ANNOUNCEMENT_DETAIL: (publicId: string) =>
      ["student-portal", "announcements", "detail", publicId] as const,
    ATTENDANCE_SUMMARY: ["student-portal", "attendance", "summary"] as const,
    ATTENDANCE_CALENDAR: (month?: number, year?: number) =>
      ["student-portal", "attendance", "calendar", month, year] as const,
    ATTENDANCE_YEARLY_REPORT: [
      "student-portal",
      "attendance",
      "yearly-report",
    ] as const,
    EXAM_SESSIONS: ["student-portal", "exams", "sessions"] as const,
    EXAM_SESSION_DETAIL: (publicId: string) =>
      ["student-portal", "exams", "sessions", publicId] as const,
    FEE_SUMMARY: ["student-portal", "fee", "summary"] as const,
    FEE_PAYMENTS: ["student-portal", "fee", "payments"] as const,
    FEE_COMPONENTS: ["student-portal", "fee", "components"] as const,
    TIMETABLE: (date?: string) =>
      ["student-portal", "timetable", date] as const,
    HOMEWORK_LIST: (date?: string) =>
      ["student-portal", "homework", "list", date] as const,
    HOMEWORK_DETAIL: (publicId: string) =>
      ["student-portal", "homework", "detail", publicId] as const,
    LEAVE_ENABLED: ["student-portal", "leave", "enabled"] as const,
    LEAVE_BALANCE: ["student-portal", "leave", "balance"] as const,
    LEAVE_REQUESTS: ["student-portal", "leave", "requests"] as const,
  },

  // Store (catalog, cart, orders)
  STORE: {
    ALL: ["store"] as const,
    CATALOG: (params?: object) => ["store", "catalog", params] as const,
    CART: ["store", "cart"] as const,
    ORDERS: (params?: object) => ["store", "orders", params] as const,
    ORDER_DETAIL: (id: string) => ["store", "orders", "detail", id] as const,
    ORDER_FILTERS: ["store", "orders", "filters"] as const,
    ID_CARD_TEMPLATES: (params?: object) =>
      ["store", "id-card-templates", params] as const,
    ID_CARD_REQUESTS: ["store", "id-card-requests"] as const,
    ID_CARD_REQUEST: (id: string) =>
      ["store", "id-card-requests", "detail", id] as const,
    BOOK_SETS: (params?: object) => ["store", "book-sets", params] as const,
    TRACKING: (token: string) => ["store", "tracking", token] as const,
    ID_CARD_DESIGNS: ["store", "id-card-designs"] as const,
    PROOFS: (params?: object) => ["store", "proofs", params] as const,
    PROOF_DETAIL: (id: string) => ["store", "proofs", "detail", id] as const,
    STUDENT_CARD: (studentId: string) =>
      ["store", "student-card", studentId] as const,
    ID_CARD_FIELDS: (level?: string, product?: string) =>
      ["store", "id-card-fields", level ?? "all", product ?? ""] as const,
    STUDENT_CARD_VALUES: (studentId: string) =>
      ["store", "student-card-values", studentId] as const,
    ID_CARD_STATUS: ["store", "id-card-status"] as const,
    ID_CARD_CORRECTIONS: ["store", "id-card-corrections"] as const,
    LOOKS: (publicId: string) => ["store", "looks", publicId] as const,
    CARD_PREVIEW: (path: string, student?: string) =>
      ["store", "card-preview", path, student ?? ""] as const,
  },

  // Global search (keyed on the user so results never cross accounts)
  SEARCH: {
    ALL: ["search"] as const,
    QUERY: (
      experience: string,
      userId: string | number,
      q: string,
      modules: string,
      limit: number,
      filters: object,
    ) => ["search", experience, userId, q, modules, limit, filters] as const,
  },

  // Notification inbox and push preferences
  NOTIFICATIONS: {
    ALL: ["notifications"] as const,
    LIST: (filters?: object) => ["notifications", "list", filters] as const,
    UNREAD_COUNT: ["notifications", "unread-count"] as const,
    PREFERENCES: ["notifications", "preferences"] as const,
  },

  // EduCard platform console
  PLATFORM: {
    ALL: ["platform"] as const,
    DASHBOARD: ["platform", "dashboard"] as const,
    ORGANIZATIONS: (params?: object) =>
      ["platform", "organizations", params] as const,
    ORGANIZATION: (id: string) =>
      ["platform", "organizations", "detail", id] as const,
    LOCATIONS: ["platform", "locations"] as const,
    TERRITORIES: ["platform", "territories"] as const,
    SCHOOL_DATA: (resource: string, params?: object) =>
      ["platform", "school", resource, params] as const,
    SCHOOL_PERSON: (resource: string, organization: string, id: string) =>
      ["platform", "school", resource, "detail", organization, id] as const,
    SCHOOL_ADMIN: (id: string) =>
      ["platform", "school-admins", "detail", id] as const,
    STAFF: (params?: object) => ["platform", "staff", params] as const,
    STAFF_MEMBER: (id: string) => ["platform", "staff", "member", id] as const,
    MASTERS: ["platform", "masters"] as const,
    MASTER_RECORDS: (key: string, params?: object) =>
      ["platform", "masters", key, params] as const,
    // Under ["platform", "masters", key] so saving a record refreshes it too.
    MASTER_RECORD: (key: string, id: string) =>
      ["platform", "masters", key, "record", id] as const,
    FEEDBACK: (params?: object) => ["platform", "feedback", params] as const,
    FEEDBACK_SUMMARY: (params?: object) =>
      ["platform", "feedback", "summary", params] as const,
    // Under ["platform", "feedback"] so updating a ticket refreshes it too.
    FEEDBACK_TICKET: (id: string) =>
      ["platform", "feedback", "ticket", id] as const,
    FEEDBACK_ASSIGNEES: ["platform", "feedback-assignees"] as const,
    // Under ["platform", "reviews"] so approving or hiding one refreshes both.
    REVIEWS: (params?: object) => ["platform", "reviews", params] as const,
    REVIEWS_SUMMARY: ["platform", "reviews", "summary"] as const,
    BACKGROUND_TASKS: (params?: object) =>
      ["platform", "background-tasks", params] as const,
    BACKGROUND_TASKS_SUMMARY: (days: number) =>
      ["platform", "background-tasks", "summary", days] as const,
    CATALOG_META: ["platform", "store", "meta"] as const,
    CATEGORIES: ["platform", "store", "categories"] as const,
    PRODUCTS: (params?: object) =>
      ["platform", "store", "products", params] as const,
    PRODUCT: (id: string) => ["platform", "store", "product", id] as const,
    DESIGNS: (params?: object) =>
      ["platform", "store", "designs", params] as const,
    DESIGN: (id: string) => ["platform", "store", "design", id] as const,
    DESIGN_REQUESTS: (params?: object) =>
      ["platform", "store", "design-requests", params] as const,
    ID_CARD_FIELDS: (organization: string, design: string) =>
      ["platform", "store", "id-card-fields", organization, design] as const,
    DESIGN_REQUEST: (id: string) =>
      ["platform", "store", "design-requests", "detail", id] as const,
    ORDERS: (params?: object) =>
      ["platform", "store", "orders", params] as const,
    ORDER_TABS: (params?: object) =>
      ["platform", "store", "orders", "tabs", params] as const,
    ORDER_PRODUCTS: (params?: object) =>
      ["platform", "store", "orders", "products", params] as const,
    ORDER: (id: string) => ["platform", "store", "order", id] as const,
    LINE: (id: string, item: number) =>
      ["platform", "store", "order", id, "line", item] as const,
    LINE_STUDENT: (id: string, item: number, student: string) =>
      ["platform", "store", "order", id, "line", item, student] as const,
    IMAGE: (url: string) => ["platform", "image", url] as const,
  },
} as const;

/**
 * API Status codes
 */
export const StatusCodes = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

export type StatusCode = (typeof StatusCodes)[keyof typeof StatusCodes];

export type QueryKeysType = typeof QueryKeys;
