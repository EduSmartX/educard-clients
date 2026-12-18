/**
 * Maps a search result's `target` (a route name from the API) to a web path for the
 * signed-in role. `id` is the result's public id; `params` carries the extra ids that
 * open a list already filtered (a class's students, a student's fees).
 */
import { generatePath } from 'react-router-dom';
import {
  SearchParamKeys as P,
  SearchTargets as T,
  USER_ROLES,
  type SearchItem,
  type SearchTargetValue,
} from '@educard/shared';
import { ROUTES } from '@/constants/app-config';

type Query = Record<string, string | undefined>;

/** `path` with its `:param` placeholder replaced by `value`. */
function fill(path: string, value: string): string {
  return path.replace(/:[A-Za-z]+/, encodeURIComponent(value));
}

/** `path` plus the non-empty query values. */
function withQuery(path: string, query: Query): string {
  const search = new URLSearchParams(
    Object.entries(query).filter((entry): entry is [string, string] => !!entry[1])
  ).toString();
  return search ? `${path}?${search}` : path;
}

/** The web path for one target of one result, or null when this role has no screen for it. */
export function resolveSearchPath(
  target: SearchTargetValue,
  item: Pick<SearchItem, 'id' | 'params'>,
  role: string | undefined
): string | null {
  const { id, params } = item;
  const isAdmin = role === USER_ROLES.ADMIN;
  const isStudent = role === USER_ROLES.STUDENT || role === USER_ROLES.PARENT;
  const isPlatformAdmin = role === USER_ROLES.EDUCARD_ADMIN;
  const markAttendance = isAdmin ? ROUTES.ATTENDANCE.MARK : ROUTES.EMPLOYEE.ATTENDANCE.MARK;
  const leaveDashboard = (userId: string | undefined) =>
    userId ? fill(ROUTES.LEAVE.USER_DASHBOARD, userId) : null;

  switch (target) {
    // School: people
    case T.STUDENT_PROFILE:
      return fill(ROUTES.STUDENTS_VIEW, id);
    case T.STUDENT_ATTENDANCE:
      return withQuery(markAttendance, { class: params[P.CLASS] });
    case T.STUDENT_MARKS:
      return withQuery(ROUTES.MARKS_OVERVIEW, { class: params[P.CLASS] });
    case T.STUDENT_FEES:
      return withQuery(ROUTES.FEES.STUDENT_FEES, {
        class: params[P.CLASS],
        search: params[P.NAME],
      });
    case T.TEACHER_PROFILE:
      return fill(ROUTES.TEACHERS_VIEW, id);
    case T.TEACHER_TIMETABLE:
      return withQuery(ROUTES.TIMETABLE_VIEW, { teacher: params[P.USER] });
    case T.TEACHER_LEAVE:
      return leaveDashboard(params[P.USER]);

    // School: classes
    case T.CLASS_DETAIL:
      return fill(ROUTES.CLASSES_VIEW, id);
    case T.CLASS_STUDENTS:
      return withQuery(ROUTES.STUDENTS, { class_assigned__public_id: id });
    case T.CLASS_TIMETABLE:
      return withQuery(ROUTES.TIMETABLE_VIEW, { class: id });
    case T.CLASS_ATTENDANCE:
      return withQuery(markAttendance, { class: id });

    // School: records
    case T.HOMEWORK_DETAIL:
      return fill(isStudent ? ROUTES.STUDENT.HOMEWORK_DETAIL : ROUTES.HOMEWORK_VIEW, id);
    case T.EXAM_DETAIL:
      return fill(ROUTES.EXAMS_VIEW, id);
    case T.EXAM_MARKS:
      return withQuery(ROUTES.MARKS_ENTRY, {
        session: params[P.SESSION],
        class: params[P.CLASS],
        exam: id,
      });
    case T.EXAM_SESSION_RESULTS:
      return ROUTES.STUDENT.EXAMS;
    case T.FEE_RECEIPT:
      return withQuery(ROUTES.FEES.PAYMENTS, {
        class: params[P.CLASS],
        student: params[P.STUDENT],
      });
    case T.LEAVE_REQUEST:
      return leaveDashboard(params[P.USER]);
    case T.ANNOUNCEMENT:
      if (isAdmin) {
        return fill(ROUTES.ANNOUNCEMENT_DETAIL, id);
      }
      return isStudent ? ROUTES.STUDENT.ANNOUNCEMENTS : ROUTES.EMPLOYEE.ANNOUNCEMENTS;
    case T.STORE_CART:
      // The store is the school admin's (the server sends cart lines to no one else).
      return isAdmin ? ROUTES.STORE.CART : null;

    // Platform console
    case T.PLATFORM_SCHOOL:
      return fill(ROUTES.PLATFORM.ORGANIZATION, id);
    case T.PLATFORM_SCHOOL_ADMIN:
      return fill(ROUTES.PLATFORM.SCHOOL_ADMIN, id);
    case T.PLATFORM_SCHOOL_TICKETS:
      return withQuery(fill(ROUTES.PLATFORM.ORGANIZATION, id), { tab: 'complaints' });
    case T.PLATFORM_SCHOOL_ORDERS:
      return withQuery(fill(ROUTES.PLATFORM.ORGANIZATION, id), { tab: 'orders' });
    case T.PLATFORM_STAFF:
      // Only EduCard admins open a staff member; agents see their team's list.
      return isPlatformAdmin ? fill(ROUTES.PLATFORM.STAFF_MEMBER, id) : ROUTES.PLATFORM.STAFF;
    case T.PLATFORM_TICKET:
      return fill(ROUTES.PLATFORM.FEEDBACK_TICKET, id);
    case T.PLATFORM_ORDER:
      return fill(ROUTES.PLATFORM.ORDER, id);
    // Catalog and master editors are EduCard admins' only (the server sends them no one else).
    case T.PLATFORM_PRODUCT:
      return isPlatformAdmin ? fill(ROUTES.PLATFORM.PRODUCT, id) : null;
    case T.PLATFORM_MASTER_RECORD:
      return isPlatformAdmin && params[P.MASTER]
        ? generatePath(ROUTES.PLATFORM.MASTER_RECORD, {
            masterKey: params[P.MASTER],
            recordId: id,
          })
        : null;
    default:
      return null;
  }
}
