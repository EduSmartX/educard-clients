/**
 * Maps a search result's `target` (a route name from the API) to a web path for the
 * signed-in role. `id` is the result's public id; `params` carries the extra ids that
 * open a list already filtered (a class's students, a student's fees).
 */
import { generatePath } from 'react-router-dom';
import {
  AttendanceReportLink,
  FEE_RECEIPT_LINK_PARAM,
  SearchParamKeys as P,
  SearchTargets as T,
  USER_ROLES,
  type SearchItem,
  type SearchTargetValue,
} from '@educard/shared';
import { ROUTES } from '@/constants/app-config';

type Query = Record<string, string | undefined>;

const STUDENT_ROLES: ReadonlySet<string> = new Set([USER_ROLES.STUDENT]);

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

/** One result and who opens it, as each target's resolver needs it. */
interface TargetContext {
  id: string;
  params: SearchItem['params'];
  isAdmin: boolean;
  isStudent: boolean;
  isPlatformAdmin: boolean;
}

type Resolver = (context: TargetContext) => string | null;

const markAttendance = ({ isAdmin }: TargetContext) =>
  isAdmin ? ROUTES.ATTENDANCE.MARK : ROUTES.EMPLOYEE.ATTENDANCE.MARK;

/** One student's attendance report, opened on that student (needs the user id). */
function studentAttendance(context: TargetContext): string {
  const { isAdmin, params } = context;
  if (!params[P.USER]) {
    return withQuery(markAttendance(context), { class: params[P.CLASS] });
  }
  return withQuery(isAdmin ? ROUTES.ATTENDANCE.REPORT : ROUTES.EMPLOYEE.ATTENDANCE.REPORT, {
    [AttendanceReportLink.VIEW]: AttendanceReportLink.STUDENT_VIEW,
    [AttendanceReportLink.CLASS]: params[P.CLASS],
    [AttendanceReportLink.STUDENT]: params[P.USER],
  });
}

/** A staff member's leave page (requests and balances). */
const leaveDashboard = ({ params }: TargetContext) =>
  params[P.USER] ? fill(ROUTES.LEAVE.USER_DASHBOARD, params[P.USER]) : null;

function myLeave({ isAdmin, isStudent }: TargetContext): string {
  if (isStudent) {
    return ROUTES.STUDENT.LEAVE;
  }
  return isAdmin ? ROUTES.LEAVE.DASHBOARD : ROUTES.EMPLOYEE.LEAVE.DASHBOARD;
}

function announcement({ id, isAdmin, isStudent }: TargetContext): string {
  if (isAdmin) {
    return fill(ROUTES.ANNOUNCEMENT_DETAIL, id);
  }
  return fill(
    isStudent ? ROUTES.STUDENT.ANNOUNCEMENT_DETAIL : ROUTES.EMPLOYEE.ANNOUNCEMENT_DETAIL,
    id
  );
}

const RESOLVERS: Partial<Record<SearchTargetValue, Resolver>> = {
  // School: people
  [T.STUDENT_PROFILE]: ({ id }) => fill(ROUTES.STUDENTS_VIEW, id),
  [T.STUDENT_ATTENDANCE]: studentAttendance,
  [T.STUDENT_MARKS]: ({ params }) => withQuery(ROUTES.MARKS_OVERVIEW, { class: params[P.CLASS] }),
  [T.STUDENT_FEES]: ({ params }) =>
    withQuery(ROUTES.FEES.STUDENT_FEES, { class: params[P.CLASS], search: params[P.NAME] }),
  [T.TEACHER_PROFILE]: ({ id }) => fill(ROUTES.TEACHERS_VIEW, id),
  [T.TEACHER_TIMETABLE]: ({ params }) =>
    withQuery(ROUTES.TIMETABLE_VIEW, { teacher: params[P.USER] }),
  [T.TEACHER_LEAVE]: leaveDashboard,

  // School: classes
  [T.CLASS_DETAIL]: ({ id }) => fill(ROUTES.CLASSES_VIEW, id),
  [T.CLASS_STUDENTS]: ({ id }) => withQuery(ROUTES.STUDENTS, { class_assigned__public_id: id }),
  [T.CLASS_TIMETABLE]: ({ id }) => withQuery(ROUTES.TIMETABLE_VIEW, { class: id }),
  [T.CLASS_ATTENDANCE]: (context) => withQuery(markAttendance(context), { class: context.id }),

  // School: records
  [T.HOMEWORK_DETAIL]: ({ id, isStudent }) =>
    fill(isStudent ? ROUTES.STUDENT.HOMEWORK_DETAIL : ROUTES.HOMEWORK_VIEW, id),
  [T.EXAM_DETAIL]: ({ id }) => fill(ROUTES.EXAMS_VIEW, id),
  [T.EXAM_MARKS]: ({ id, params }) =>
    withQuery(ROUTES.MARKS_ENTRY, { session: params[P.SESSION], class: params[P.CLASS], exam: id }),
  [T.EXAM_SESSION_RESULTS]: () => ROUTES.STUDENT.EXAMS,
  [T.FEE_RECEIPT]: ({ params }) =>
    withQuery(ROUTES.FEES.PAYMENTS, { class: params[P.CLASS], student: params[P.STUDENT] }),
  [T.MY_FEE_RECEIPT]: ({ id }) => withQuery(ROUTES.STUDENT.FEE, { [FEE_RECEIPT_LINK_PARAM]: id }),
  [T.LEAVE_REQUEST]: leaveDashboard,
  [T.LEAVE_BALANCE]: leaveDashboard,
  [T.MY_LEAVE]: myLeave,
  [T.COMPLAINT]: ({ id }) => fill(ROUTES.FEEDBACK_DETAIL, id),
  [T.ANNOUNCEMENT]: announcement,
  // The store is the school admin's (the server sends cart lines to no one else).
  [T.STORE_CART]: ({ isAdmin }) => (isAdmin ? ROUTES.STORE.CART : null),
  // The web has no page per order: the Orders list, filtered to this order's number.
  [T.STORE_ORDER]: ({ isAdmin, params }) =>
    isAdmin ? withQuery(ROUTES.STORE.ORDERS, { search: params[P.ORDER_NUMBER] }) : null,

  // Platform console
  [T.PLATFORM_SCHOOL]: ({ id }) => fill(ROUTES.PLATFORM.ORGANIZATION, id),
  [T.PLATFORM_SCHOOL_ADMIN]: ({ id }) => fill(ROUTES.PLATFORM.SCHOOL_ADMIN, id),
  [T.PLATFORM_SCHOOL_TICKETS]: ({ id }) =>
    withQuery(fill(ROUTES.PLATFORM.ORGANIZATION, id), { tab: 'complaints' }),
  [T.PLATFORM_SCHOOL_ORDERS]: ({ id }) =>
    withQuery(fill(ROUTES.PLATFORM.ORGANIZATION, id), { tab: 'orders' }),
  // Only EduCard admins open a staff member; agents see their team's list.
  [T.PLATFORM_STAFF]: ({ id, isPlatformAdmin }) =>
    isPlatformAdmin ? fill(ROUTES.PLATFORM.STAFF_MEMBER, id) : ROUTES.PLATFORM.STAFF,
  [T.PLATFORM_TICKET]: ({ id }) => fill(ROUTES.PLATFORM.FEEDBACK_TICKET, id),
  [T.PLATFORM_ORDER]: ({ id }) => fill(ROUTES.PLATFORM.ORDER, id),
  // Catalog and master editors are EduCard admins' only (the server sends them no one else).
  [T.PLATFORM_PRODUCT]: ({ id, isPlatformAdmin }) =>
    isPlatformAdmin ? fill(ROUTES.PLATFORM.PRODUCT, id) : null,
  [T.PLATFORM_MASTER_RECORD]: ({ id, params, isPlatformAdmin }) =>
    isPlatformAdmin && params[P.MASTER]
      ? generatePath(ROUTES.PLATFORM.MASTER_RECORD, { masterKey: params[P.MASTER], recordId: id })
      : null,
};

/** The web path for one target of one result, or null when this role has no screen for it. */
export function resolveSearchPath(
  target: SearchTargetValue,
  item: Pick<SearchItem, 'id' | 'params'>,
  role: string | undefined
): string | null {
  const resolver = RESOLVERS[target];
  if (!resolver) {
    return null;
  }
  return resolver({
    id: item.id,
    params: item.params,
    isAdmin: role === USER_ROLES.ADMIN,
    isStudent: STUDENT_ROLES.has(role ?? ''),
    isPlatformAdmin: role === USER_ROLES.EDUCARD_ADMIN,
  });
}
