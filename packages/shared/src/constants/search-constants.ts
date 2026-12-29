/**
 * Global search: limits, module names, route targets and result params.
 * Mirrors the backend's `edusphere/search/constants.py`; shared by web and mobile.
 */

/** Shortest and longest query the search API accepts. */
export const SEARCH_MIN_LENGTH = 2;
export const SEARCH_MAX_LENGTH = 100;

/** Results per group in "All" on the results page, and the most pages listed. */
export const SEARCH_GROUP_LIMIT = 5;
/** Results when one module's tab is open (the API's maximum). */
export const SEARCH_TAB_LIMIT = 40;
export const SEARCH_PAGE_LIMIT = 6;

/** Search results stay fresh for this long (a repeat query reuses them). */
export const SEARCH_STALE_MS = 30 * 1000;

/** The API answers this while search is switched off; apps then offer page search only. */
export const SEARCH_UNAVAILABLE_STATUS = 404;
/**
 * Record search on the results page runs on Enter or the Search button, or once typing
 * has paused this long: long enough that typing a word ("Vinod") sends one request, not
 * one per pause between letters.
 */
export const SEARCH_TYPING_PAUSE_MS = 1200;

export const SearchExperience = {
  SCHOOL: "school",
  PLATFORM: "platform",
} as const;
export type SearchExperienceValue =
  (typeof SearchExperience)[keyof typeof SearchExperience];

/** Result group names (`module` in the response). */
export const SearchModules = {
  TOP: "top",
  STUDENTS: "students",
  TEACHERS: "teachers",
  CLASSES: "classes",
  HOMEWORK: "homework",
  EXAMS: "exams",
  FEE_RECEIPTS: "fee_receipts",
  LEAVE: "leave",
  LEAVE_BALANCES: "leave_balances",
  ANNOUNCEMENTS: "announcements",
  /** Complaints (feedback) raised in the school: admins all, others their own. */
  COMPLAINTS: "complaints",
  /** Lines in the school admin's own active store cart. */
  CART: "cart",
  SCHOOLS: "schools",
  /** Tab only: schools awaiting approval (never part of "All"). */
  PENDING_SCHOOLS: "pending_schools",
  SCHOOL_ADMINS: "school_admins",
  STAFF: "staff",
  TICKETS: "tickets",
  ORDERS: "orders",
  PRODUCTS: "products",
  MASTER_DATA: "master_data",
} as const;
export type SearchModuleValue =
  (typeof SearchModules)[keyof typeof SearchModules];

/** Tab labels for the modules a user may search (the API's `modules`). */
export const SEARCH_MODULE_LABELS: Record<string, string> = {
  [SearchModules.TOP]: "Top results",
  [SearchModules.STUDENTS]: "Students",
  [SearchModules.TEACHERS]: "Teachers",
  [SearchModules.CLASSES]: "Classes",
  [SearchModules.HOMEWORK]: "Homework",
  [SearchModules.EXAMS]: "Exams",
  [SearchModules.FEE_RECEIPTS]: "Fee receipts",
  [SearchModules.LEAVE]: "Leave requests",
  [SearchModules.LEAVE_BALANCES]: "Leave balances",
  [SearchModules.ANNOUNCEMENTS]: "Announcements",
  [SearchModules.COMPLAINTS]: "Complaints",
  [SearchModules.CART]: "Cart",
  [SearchModules.SCHOOLS]: "Schools",
  [SearchModules.PENDING_SCHOOLS]: "Pending approval",
  [SearchModules.SCHOOL_ADMINS]: "Admins",
  [SearchModules.STAFF]: "Staff",
  [SearchModules.TICKETS]: "Tickets",
  [SearchModules.ORDERS]: "Orders",
  [SearchModules.PRODUCTS]: "Products",
  [SearchModules.MASTER_DATA]: "Master data",
};

/** `type` of a result item; apps pick an icon per type. */
export const SearchItemTypes = {
  STUDENT: "student",
  TEACHER: "teacher",
  CLASS: "class",
  HOMEWORK: "homework",
  EXAM: "exam",
  EXAM_SESSION: "exam_session",
  FEE_RECEIPT: "fee_receipt",
  LEAVE_REQUEST: "leave_request",
  LEAVE_BALANCE: "leave_balance",
  ANNOUNCEMENT: "announcement",
  COMPLAINT: "complaint",
  CART_ITEM: "cart_item",
  SCHOOL: "school",
  SCHOOL_ADMIN: "school_admin",
  STAFF: "staff",
  TICKET: "ticket",
  ORDER: "order",
  PRODUCT: "product",
  MASTER_RECORD: "master_record",
} as const;

/** Route names a result or action opens; each app maps them to its own screens. */
export const SearchTargets = {
  STUDENT_PROFILE: "student_profile",
  STUDENT_ATTENDANCE: "student_attendance",
  STUDENT_MARKS: "student_marks",
  STUDENT_FEES: "student_fees",
  TEACHER_PROFILE: "teacher_profile",
  TEACHER_TIMETABLE: "teacher_timetable",
  TEACHER_LEAVE: "teacher_leave",
  CLASS_DETAIL: "class_detail",
  CLASS_STUDENTS: "class_students",
  CLASS_TIMETABLE: "class_timetable",
  CLASS_ATTENDANCE: "class_attendance",
  HOMEWORK_DETAIL: "homework_detail",
  EXAM_DETAIL: "exam_detail",
  EXAM_MARKS: "exam_marks",
  EXAM_SESSION_RESULTS: "exam_session_results",
  FEE_RECEIPT: "fee_receipt",
  /** A student's or parent's own receipt, opened on their fee page (id: the payment). */
  MY_FEE_RECEIPT: "my_fee_receipt",
  LEAVE_REQUEST: "leave_request",
  /** Another person's leave balances (params: USER); MY_LEAVE is the user's own leave page. */
  LEAVE_BALANCE: "leave_balance",
  MY_LEAVE: "my_leave",
  ANNOUNCEMENT: "announcement",
  /** A complaint's detail page (the result's id is its public id). */
  COMPLAINT: "complaint",
  STORE_CART: "store_cart",
  /** One of the school's own orders (id: the order; params carry its number). */
  STORE_ORDER: "store_order",
  PLATFORM_SCHOOL: "platform_school",
  /** A school admin's console page; params carry their school (SCHOOL). */
  PLATFORM_SCHOOL_ADMIN: "platform_school_admin",
  PLATFORM_SCHOOL_TICKETS: "platform_school_tickets",
  PLATFORM_SCHOOL_ORDERS: "platform_school_orders",
  PLATFORM_STAFF: "platform_staff",
  PLATFORM_TICKET: "platform_ticket",
  PLATFORM_ORDER: "platform_order",
  PLATFORM_PRODUCT: "platform_product",
  PLATFORM_MASTER_RECORD: "platform_master_record",
} as const;
export type SearchTargetValue =
  (typeof SearchTargets)[keyof typeof SearchTargets];

/** Keys of a result's `params`: the extra ids a target needs to open filtered. */
export const SearchParamKeys = {
  CLASS: "class",
  SESSION: "session",
  STUDENT: "student",
  USER: "user",
  NAME: "name",
  /** A master record's table key ("subjects"), for the console's master editor. */
  MASTER: "master",
  /** The school a result belongs to (a school admin's). */
  SCHOOL: "school",
  /** An order's number, to open the web's order list filtered to it. */
  ORDER_NUMBER: "order_number",
} as const;

export const SearchText = {
  SCHOOL_PLACEHOLDER: "Search students, classes, homework, orders...",
  STUDENT_PLACEHOLDER: "Search pages, homework, exams...",
  PLATFORM_PLACEHOLDER: "Search schools, staff, tickets, orders...",
  PAGES: "Pages",
  ALL: "All",
  /** A tab has more matches than it shows (40); in "All" a group offers "View all". */
  MORE_IN_TAB: `${SEARCH_TAB_LIMIT}+`,
  TYPE_MORE: `Type at least ${SEARCH_MIN_LENGTH} characters to search records.`,
  NO_RESULTS: "No matches found.",
  NO_RESULTS_TEACHER: "No matches in your classes.",
  /** Dated modules (homework, complaints, announcements) cover recent days only. */
  NO_RECENT_RESULTS: "No matches in the last {days} days for {modules}.",
  ERROR: "Search failed.",
  RETRY: "Retry",
  SEARCHING: "Searching...",
  RECENT: "Recently opened",
  SEARCH: "Search",
  CLOSE: "Close search",
  CLEAR: "Clear search",
  /** The box's first row: Enter searches records on the results page. */
  SEARCH_FOR: "Search records for",
  PRESS_ENTER: "Enter",
  RESULTS_TITLE: "Search results",
  RESULTS_FOR: "Results for",
  /** Results page before a search is entered. */
  START: "Type what you are looking for and press Enter.",
  VIEW_ALL: "View all",
  UNAVAILABLE: "Record search is not available right now.",
  /** Search filters: off by default. */
  FILTERS: "Filters",
  SIMILAR_SPELLINGS: "Include similar spellings",
  SIMILAR_SPELLINGS_HINT: "Also find names spelt slightly differently",
  DATE_RANGE: "Created or updated",
  DATE_RANGE_HINT: "Searches every module within these dates",
  DATE_FROM: "From",
  DATE_TO: "To",
  CLEAR_FILTERS: "Clear filters",
  DATE_RANGE_INVALID: "The From date must be on or before the To date.",
  NO_RESULTS_IN_RANGE: "No matches created or updated in the chosen dates.",
} as const;
