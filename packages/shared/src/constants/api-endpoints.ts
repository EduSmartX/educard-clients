/**
 * API Endpoints Constants for EduCard Backend
 * Based on Django REST Framework Router Configuration
 * All endpoints are prefixed with /api/ (configured in api client)
 *
 * Shared across Web, iOS, and Android
 */

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: "/auth/login/",
    LOGIN_CHALLENGE: "/auth/login-challenge/",
    LOGIN_PUBLIC_KEY: "/auth/encryption/public-key/",
    LOGOUT: "/auth/logout/",
    LOGOUT_ALL: "/auth/logout-all/",
    REGISTER: "/auth/register/",
    TOKEN_OBTAIN: "/auth/token/",
    TOKEN_REFRESH: "/auth/token/refresh/",
    ME: "/auth/me/",
    CHANGE_PASSWORD: "/auth/change-password/",
    PASSWORD_RESET_REQUEST: "/auth/password-reset-request/",
    PASSWORD_RESET_VERIFY: "/auth/password-reset-verify/",
  },

  ORGANIZATIONS: {
    BASE: "/organizations/",
    LIST: "/organizations/",
    CREATE: "/organizations/",
    DETAIL: (id: string) => `/organizations/${id}/`,
    UPDATE: (id: string) => `/organizations/${id}/`,
    PATCH: (id: string) => `/organizations/${id}/`,
    DELETE: (id: string) => `/organizations/${id}/`,

    REGISTER: "/organizations/register/",
    PROFILE: "/organizations/profile/",
    UPDATE_PROFILE: "/organizations/profile/update/",
    APPROVE: (id: string) => `/organizations/${id}/approve/`,
    REJECT: (id: string) => `/organizations/${id}/reject/`,
    ACTIVATE: (id: string) => `/organizations/${id}/activate/`,
    DEACTIVATE: (id: string) => `/organizations/${id}/deactivate/`,

    OTP: {
      SEND: "/organizations/otp/send/",
      VERIFY: "/organizations/otp/verify/",
    },
  },

  ORGANIZATION_PREFERENCES: {
    LIST: "/organization-preferences/",
    CREATE: "/organization-preferences/",
    DETAIL: (id: string) => `/organization-preferences/${id}/`,
    UPDATE: (id: string) => `/organization-preferences/${id}/`,
    PATCH: (id: string) => `/organization-preferences/${id}/`,

    BULK_UPDATE: "/organization-preferences/bulk-update/",
    RESET: (id: string) => `/organization-preferences/${id}/reset/`,
  },

  USERS: {
    LIST: "/users/",
    CREATE: "/users/",
    DETAIL: (id: string) => `/users/${id}/`,
    UPDATE: (id: string) => `/users/${id}/`,
    PATCH: (id: string) => `/users/${id}/`,
    DELETE: (id: string) => `/users/${id}/`,

    PROFILE: "/users/profile/",
    UPDATE_PROFILE: "/users/profile/update/",
    UPDATE_ADDRESS: (id: string) => `/users/${id}/update-address/`,
    MANAGEABLE_USERS: "/users/manageable-users/",
    SUPERVISORS: "/users/supervisors/",
  },

  // Student Portal - self-service endpoints for the authenticated student user
  // Each module mounts its own `student/...` sub-path under its own app prefix
  // (there is no single unified `/student/` namespace on the backend).
  STUDENT_PORTAL: {
    DASHBOARD: "/students/student/dashboard/",
    ANNOUNCEMENTS: {
      LIST: "/notifications/student/announcements/",
      DETAIL: (publicId: string) =>
        `/notifications/student/announcements/${publicId}/`,
    },
    ATTENDANCE: {
      SUMMARY: "/attendance/student/summary/",
      CALENDAR: "/attendance/student/calendar/",
      YEARLY_REPORT: "/attendance/student/yearly-report/",
    },
    EXAMS: {
      SESSIONS: "/exams/student/sessions/",
      SESSION_DETAIL: (publicId: string) =>
        `/exams/student/sessions/${publicId}/`,
    },
    FEE: {
      SUMMARY: "/fee/student/summary/",
      PAYMENTS: "/fee/student/payments/",
      PAYMENT_DETAIL: (publicId: string) =>
        `/fee/student/payments/${publicId}/`,
      COMPONENTS: "/fee/student/components/",
      COMPONENT_OPT_OUT: (publicId: string) =>
        `/fee/student/components/${publicId}/opt-out/`,
      COMPONENT_OPT_IN: (publicId: string) =>
        `/fee/student/components/${publicId}/opt-in/`,
    },
    TIMETABLE: "/timetable/student/",
    HOMEWORK: {
      LIST: "/homework/student/",
      DETAIL: (publicId: string) => `/homework/student/${publicId}/`,
      SUBMIT: (publicId: string) => `/homework/student/${publicId}/submit/`,
    },
    LEAVE: {
      ENABLED: "/leave/student/enabled/",
      BALANCE: "/leave/student/balance/",
      REQUESTS: "/leave/student/requests/",
      REQUEST_DETAIL: (publicId: string) =>
        `/leave/student/requests/${publicId}/`,
    },
  },

  ATTACHMENTS: {
    MY_PHOTO_UPLOAD: "/attachments/employee/profile-image/my-photo/upload/",
    MY_PHOTO: "/attachments/employee/profile-image/my-photo/",
    /** Checks a profile photo (face, clarity, size) without saving it. */
    VALIDATE_PHOTO: "/attachments/employee/profile-image/validate-photo/",
    USER_PHOTO_UPLOAD: (publicId: string) =>
      `/attachments/employee/profile-image/user/${publicId}/upload/`,
    USER_PHOTO: (publicId: string) =>
      `/attachments/employee/profile-image/user/${publicId}/`,
    ORG_BRANDING: (imageType: string) =>
      `/attachments/employee/profile-image/org-branding/${imageType}/`,
    /** The picture a drawn or typed signature becomes (nothing is saved). */
    SIGNATURE_PREVIEW: "/attachments/signatures/preview/",
    /** The school admin's own signature (profile settings): GET, PUT, DELETE. */
    MY_SIGNATURE: "/attachments/signatures/mine/",
  },

  MASTER: {
    SUBJECTS: {
      LIST: "/core/subjects/",
      DETAIL: (id: string) => `/core/subjects/${id}/`,
    },

    DEPARTMENTS: {
      LIST: "/core/departments/",
      DETAIL: (id: string) => `/core/departments/${id}/`,
    },

    CLASSES: {
      LIST: "/core/classes/",
      DETAIL: (id: string) => `/core/classes/${id}/`,
    },

    LEAVE_TYPES: {
      LIST: "/core/leave-types/",
      CREATE: "/core/leave-types/",
      DETAIL: (id: string) => `/core/leave-types/${id}/`,
      UPDATE: (id: string) => `/core/leave-types/${id}/`,
      DELETE: (id: string) => `/core/leave-types/${id}/`,
    },

    ROLE_TYPES: {
      LIST: "/core/organization-role-types/",
      CREATE: "/core/organization-role-types/",
      DETAIL: (id: string) => `/core/organization-role-types/${id}/`,
      UPDATE: (id: string) => `/core/organization-role-types/${id}/`,
      DELETE: (id: string) => `/core/organization-role-types/${id}/`,
    },

    PREFERENCES: {
      LIST: "/master/organization-preferences/",
      CREATE: "/master/organization-preferences/",
      DETAIL: (id: string) => `/master/organization-preferences/${id}/`,
      UPDATE: (id: string) => `/master/organization-preferences/${id}/`,
      DELETE: (id: string) => `/master/organization-preferences/${id}/`,
    },
  },

  // Fee Management
  FEE: {
    // Admin endpoints
    ADMIN: {
      STRUCTURES: {
        LIST: "/fee/admin/structures/",
        CREATE: "/fee/admin/structures/",
        DETAIL: (id: string) => `/fee/admin/structures/${id}/`,
        UPDATE: (id: string) => `/fee/admin/structures/${id}/`,
        DELETE: (id: string) => `/fee/admin/structures/${id}/`,
        CLASS_CHANGE_IMPACT: (id: string) =>
          `/fee/admin/structures/${id}/class-change-impact/`,
      },
      STUDENT_FEES: {
        LIST: "/fee/admin/student-fees/",
        CREATE: "/fee/admin/student-fees/",
        DETAIL: (id: string) => `/fee/admin/student-fees/${id}/`,
        UPDATE: (id: string) => `/fee/admin/student-fees/${id}/`,
        DELETE: (id: string) => `/fee/admin/student-fees/${id}/`,
        ELIGIBLE_STUDENTS: "/fee/admin/student-fees/eligible-students/",
        PAYMENT_STATUS: (id: string) =>
          `/fee/admin/student-fees/${id}/payment_status/`,
        UPDATE_COMPONENTS: (id: string) =>
          `/fee/admin/student-fees/${id}/update-components/`,
        REVIEW_COMPONENT_REQUESTS: (id: string) =>
          `/fee/admin/student-fees/${id}/review-component-requests/`,
      },
      PAYMENTS: {
        LIST: "/fee/admin/payments/",
        EXPORT: "/fee/admin/payments/export/",
        SUMMARY: "/fee/admin/payments/summary/",
        CREATE: "/fee/admin/payments/",
        DETAIL: (id: string) => `/fee/admin/payments/${id}/`,
      },
      DASHBOARD: {
        LIST: "/fee/admin/dashboard/",
        DEFAULTERS: "/fee/admin/dashboard/defaulters/",
      },
      REMINDERS: {
        CREATE: "/fee/admin/reminders/",
        BULK: "/fee/admin/reminders/bulk/",
      },
    },
    // Parent/Student endpoints (read-only)
    PARENT: {
      LIST: "/fee/parent/fees/",
      DETAIL: (id: string) => `/fee/parent/fees/${id}/`,
      PAYMENTS: (id: string) => `/fee/parent/fees/${id}/payments/`,
    },
  },

  FEEDBACK: {
    LIST: "/feedback/entries/",
    CREATE: "/feedback/entries/",
    DETAIL: (id: string) => `/feedback/entries/${id}/`,

    REVIEWS: {
      LIST: "/feedback/reviews/",
      CREATE: "/feedback/reviews/",
      ME: "/feedback/reviews/me/",
      PUBLIC: "/feedback/reviews/public/",
    },
  },

  STORE: {
    CATALOG: "/store/catalog/",
    CATALOG_IMAGE: (publicId: string) => `/store/catalog/${publicId}/image/`,
    CATALOG_PROPERTIES: (publicId: string) =>
      `/store/catalog/${publicId}/properties/`,
    CATALOG_CUSTOMIZATION: (publicId: string) =>
      `/store/catalog/${publicId}/customization/`,
    CATALOG_PUBLISH: (publicId: string) =>
      `/store/catalog/${publicId}/publish/`,
    CATALOG_CARD_CLASSES: (publicId: string) =>
      `/store/catalog/${publicId}/card-classes/`,
    CATALOG_LOOKS: (publicId: string) => `/store/catalog/${publicId}/looks/`,
    CATALOG_CLASS_LOOK: (publicId: string) =>
      `/store/catalog/${publicId}/looks/classes/`,
    CATALOG_PHOTOS: (publicId: string) => `/store/catalog/${publicId}/photos/`,
    CATALOG_PHOTO_DETAIL: (publicId: string, photoId: string) =>
      `/store/catalog/${publicId}/photos/${photoId}/`,
    ID_CARD_DESIGNS: "/store/id-card-designs/",
    ID_CARD_TEMPLATE_PREVIEW: (publicId: string) =>
      `/store/id-card-templates/${publicId}/preview/`,
    ID_CARD_TEMPLATES: "/store/id-card-templates/",
    ID_CARD_TEMPLATE_DETAIL: (publicId: string) =>
      `/store/id-card-templates/${publicId}/`,
    /** The school's own ID card artwork, from upload to an approved design. */
    ID_CARD_REQUESTS: "/store/id-card-requests/",
    ID_CARD_REQUEST: (publicId: string) =>
      `/store/id-card-requests/${publicId}/`,
    ID_CARD_REQUEST_APPROVE: (publicId: string) =>
      `/store/id-card-requests/${publicId}/approve/`,
    ID_CARD_REQUEST_CHANGES: (publicId: string) =>
      `/store/id-card-requests/${publicId}/request-changes/`,
    BOOK_SETS: "/store/book-sets/",
    BOOK_SET_DETAIL: (publicId: string) => `/store/book-sets/${publicId}/`,
    TRACK: (token: string) => `/store/track/${token}/`,
    TRACK_EVENTS: (token: string) => `/store/track/${token}/events/`,
    /** Public, no login: what a shipment QR shows (the app's shipment screen). */
    SHIPMENT_PUBLIC: (token: string) => `/store/shipments/${token}/`,
    CART: "/store/cart/",
    CART_ITEMS: "/store/cart/items/",
    CART_ITEM_DETAIL: (publicId: string) => `/store/cart/items/${publicId}/`,
    ORDERS: "/store/orders/",
    /** Statuses and ordered products, for the order list filters. */
    ORDER_FILTERS: "/store/orders/filters/",
    ORDER_DETAIL: (publicId: string) => `/store/orders/${publicId}/`,
    PROOFS: "/store/proofs/",
    PROOF_DETAIL: (publicId: string) => `/store/proofs/${publicId}/`,
    PROOF_DECISION: (publicId: string) => `/store/proofs/${publicId}/decision/`,
    STUDENT_CARD: (studentId: string) => `/store/student-cards/${studentId}/`,
    /** The school's extra ID card fields; school-level values are set per field. */
    ID_CARD_FIELDS: "/store/id-card-fields/",
    ID_CARD_FIELD_VALUE: (publicId: string) =>
      `/store/id-card-fields/${publicId}/value/`,
    /** Public, no login: what an ID card's verification QR shows. */
    ID_CARD_VERIFY: (token: string) => `/store/id-cards/verify/${token}/`,
    /** Whether the school has an approved ID card design (gates "ID Card Review"). */
    ID_CARD_STATUS: "/store/id-card-status/",
    ID_CARD_CORRECTIONS: "/store/id-card-corrections/",
  },

  /** Global search: school portal header and platform console ⌘K. */
  SEARCH: {
    SCHOOL: "/school/search/",
    PLATFORM: "/platform/search/",
  },

  /** EduCard platform console (EduCard admins and agents). */
  PLATFORM: {
    DASHBOARD: "/platform/organizations/dashboard/",
    ORGANIZATIONS: "/platform/organizations/",
    ORGANIZATION_LOCATIONS: "/platform/organizations/locations/",
    /** The territory master (schools and agents share it). */
    TERRITORIES: "/platform/organizations/territories/",
    ORGANIZATION_DETAIL: (id: string) => `/platform/organizations/${id}/`,
    ORGANIZATION_APPROVE: (id: string) =>
      `/platform/organizations/${id}/approve/`,
    ORGANIZATION_REJECT: (id: string) =>
      `/platform/organizations/${id}/reject/`,
    ORGANIZATION_ASSIGN_AGENT: (id: string) =>
      `/platform/organizations/${id}/assign-agent/`,
    TEACHERS: "/platform/teachers/",
    CLASSES: "/platform/classes/",
    SUBJECTS: "/platform/subjects/",
    STUDENTS: "/platform/students/",
    SCHOOL_ADMIN: (id: string) => `/platform/school-admins/${id}/`,
    SCHOOL_ADMIN_RESEND_INVITE: (id: string) =>
      `/platform/school-admins/${id}/resend-invite/`,
    SCHOOL_ADMIN_SIGN_OUT: (id: string) =>
      `/platform/school-admins/${id}/sign-out/`,
    STAFF: "/platform/staff/",
    STAFF_DETAIL: (id: string) => `/platform/staff/${id}/`,
    STAFF_ACTIVATE: (id: string) => `/platform/staff/${id}/activate/`,
    STAFF_DEACTIVATE: (id: string) => `/platform/staff/${id}/deactivate/`,
    STAFF_RESTORE: (id: string) => `/platform/staff/${id}/restore/`,
    STAFF_RESET_PASSWORD: (id: string) =>
      `/platform/staff/${id}/reset-password/`,
    STAFF_RESEND_INVITE: (id: string) => `/platform/staff/${id}/resend-invite/`,
    STAFF_PHOTO: (id: string) => `/platform/staff/${id}/photo/`,
    MASTERS: "/platform/masters/",
    MASTER_RECORDS: (key: string) => `/platform/masters/${key}/`,
    MASTER_RECORD: (key: string, id: string) =>
      `/platform/masters/${key}/${id}/`,
    MASTER_RESTORE: (key: string, id: string) =>
      `/platform/masters/${key}/${id}/restore/`,
    FEEDBACK: "/platform/feedback/",
    FEEDBACK_SUMMARY: "/platform/feedback/summary/",
    FEEDBACK_DETAIL: (id: string) => `/platform/feedback/${id}/`,
    FEEDBACK_ASSIGNEES: "/platform/feedback/assignees/",
    REVIEWS: "/platform/reviews/",
    REVIEWS_SUMMARY: "/platform/reviews/summary/",
    REVIEW_APPROVE: (id: string) => `/platform/reviews/${id}/approve/`,
    REVIEW_HIDE: (id: string) => `/platform/reviews/${id}/hide/`,
    BACKGROUND_TASKS: "/platform/background-tasks/",
    BACKGROUND_TASKS_SUMMARY: "/platform/background-tasks/summary/",
    STORE: {
      CATALOG_META: "/platform/store/catalog/meta/",
      CATEGORIES: "/platform/store/categories/",
      CATEGORY: (id: string) => `/platform/store/categories/${id}/`,
      PRODUCTS: "/platform/store/products/",
      PRODUCT: (id: string) => `/platform/store/products/${id}/`,
      DESIGNS: "/platform/store/designs/",
      DESIGN: (id: string) => `/platform/store/designs/${id}/`,
      DESIGN_PREVIEW: "/platform/store/designs/preview/",
      DESIGN_RENDER: (id: string, side: string) =>
        `/platform/store/designs/${id}/render/${side}/`,
      DESIGN_STARTER: "/platform/store/designs/starter/",
      /** A school's extra ID card fields (?organization=<public_id> to list). */
      ID_CARD_FIELDS: "/platform/store/id-card-fields/",
      ID_CARD_FIELD: (id: string) => `/platform/store/id-card-fields/${id}/`,
      DESIGN_REQUESTS: "/platform/store/design-requests/",
      DESIGN_REQUEST: (id: string) => `/platform/store/design-requests/${id}/`,
      /** accept | reject | start-design | send-for-review */
      DESIGN_REQUEST_MOVE: (id: string, move: string) =>
        `/platform/store/design-requests/${id}/${move}/`,
      ORDERS: "/platform/store/orders/",
      ORDER_TABS: "/platform/store/orders/tabs/",
      /** The products the orders hold, for the product filter. */
      ORDER_PRODUCTS: "/platform/store/orders/products/",
      ORDER: (id: string) => `/platform/store/orders/${id}/`,
      ORDER_STATUS: (id: string) => `/platform/store/orders/${id}/status/`,
      ORDER_SEND_PROOF: (id: string) =>
        `/platform/store/orders/${id}/send-proof/`,
      ORDER_SEND_ALL_PROOFS: (id: string) =>
        `/platform/store/orders/${id}/send-all-proofs/`,
      ORDER_SHIP: (id: string) => `/platform/store/orders/${id}/ship/`,
      LINE: (id: string, item: number) =>
        `/platform/store/orders/${id}/lines/${item}/`,
      LINE_STUDENT: (id: string, item: number, student: string) =>
        `/platform/store/orders/${id}/lines/${item}/students/${student}/`,
      LINE_ACTION: (id: string, item: number) =>
        `/platform/store/orders/${id}/lines/${item}/actions/`,
      LINE_PROOF_PDF: (id: string, item: number) =>
        `/platform/store/orders/${id}/lines/${item}/proof-pdf/`,
      LINE_CARD: (id: string, item: number, student: string, side: string) =>
        `/platform/store/orders/${id}/lines/${item}/cards/${student}/${side}/`,
      LINE_PRINT: (id: string, item: number, output: string, profile: number) =>
        `/platform/store/orders/${id}/lines/${item}/print/${output}/${profile}/`,
      LINE_PACKING_LIST: (id: string, item: number) =>
        `/platform/store/orders/${id}/lines/${item}/packing-list/`,
      SHIPMENT_LABEL: (id: string) => `/platform/store/shipments/${id}/label/`,
      SHIPMENT_EVENTS: (id: string) =>
        `/platform/store/shipments/${id}/events/`,
    },
  },
} as const;

/**
 * Helper function to build URL with query parameters
 */
export const buildUrl = (
  endpoint: string,
  params?: Record<string, string | number | boolean | undefined | null>,
): string => {
  if (!params) {
    return endpoint;
  }

  const queryString = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`,
    )
    .join("&");

  return queryString ? `${endpoint}?${queryString}` : endpoint;
};

export type ApiEndpointsType = typeof API_ENDPOINTS;
