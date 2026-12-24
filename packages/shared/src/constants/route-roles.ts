/**
 * Who may open each group of pages and screens, shared by web routes and mobile screens.
 */

import { EDUCARD_ROLES, USER_ROLES } from "./user-constants";

const { ADMIN, TEACHER, SCHOOL_STAFF, STUDENT, EDUCARD_ADMIN } = USER_ROLES;

/**
 * Each list is the backend's role list for the APIs those pages load (IsOrgAdmin,
 * IsOrgAdminOrTeacher, IsEmployee, IsSchoolUser and so on). Route guards, mobile screen
 * registration and the menus all read these, so a page is never linked for a role it refuses.
 */
export const ROUTE_ROLES = {
  /** Fees, school setup, teachers' and classes' admin pages, the store, exam setup. */
  ADMIN: [ADMIN],
  /** Students, subjects, homework, attendance, timetable, marks, leave reviews, ID card proofs. */
  ADMIN_TEACHER: [ADMIN, TEACHER],
  /** Exam pages, leave requests, coming-soon pages (school staff included). */
  SCHOOL_EMPLOYEE: [ADMIN, TEACHER, SCHOOL_STAFF],
  /** Feedback, holidays and exceptional work days (every school user, not the EduCard console). */
  SCHOOL_USER: [ADMIN, TEACHER, SCHOOL_STAFF, STUDENT],
  /** Announcements: the admin manages them, students read theirs. */
  ANNOUNCEMENTS: [ADMIN, STUDENT],
  /** A student's own account: linked sibling profiles. */
  STUDENT: [STUDENT],
  /** The student portal: a student, or a parent signed in to their child's account. */
  STUDENT_PORTAL: [STUDENT],
  /** Global search: the school search users and the EduCard console. */
  SEARCH: [ADMIN, TEACHER, STUDENT, ...EDUCARD_ROLES],
  /** Shipment tracking (QR target): the ordering school's admin and EduCard staff. */
  SHIPMENT: [ADMIN, ...EDUCARD_ROLES],
  /** The EduCard console. */
  PLATFORM: [...EDUCARD_ROLES],
  /** EduCard master data and store catalog. */
  PLATFORM_ADMIN: [EDUCARD_ADMIN],
} as const satisfies Record<string, readonly string[]>;

/** Whether `role` (as stored, any case) is in a ROUTE_ROLES list. */
export function hasRouteRole(
  role: string | null | undefined,
  roles: readonly string[],
): boolean {
  return !!role && roles.includes(role.toLowerCase());
}
