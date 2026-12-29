/**
 * Maps a search result's `target` (a route name from the API) to a mobile screen and
 * its params for the signed-in role. `params` on the result carries the extra ids a
 * screen needs to open filtered (a student's class, an exam's session).
 */

import {
  isPlatformRole,
  SearchParamKeys as P,
  SearchTargets as T,
  USER_ROLES,
  type SearchItem,
  type SearchTargetValue,
} from '@educard/shared';

import { canOpenScreen } from '@/navigation/screen-roles';
import type { SharedStackParamList } from '@/navigation/types';

/** A shared-stack screen with its params. */
export type SearchRoute = {
  [K in keyof SharedStackParamList]: {
    screen: K;
    params: SharedStackParamList[K];
  };
}[keyof SharedStackParamList];

const route = <K extends keyof SharedStackParamList>(
  screen: K,
  params: SharedStackParamList[K],
): SearchRoute => ({ screen, params }) as SearchRoute;

const STUDENT_ROLES: ReadonlySet<string> = new Set([USER_ROLES.STUDENT]);

/** One result and who opens it, as each target's resolver needs it. */
interface TargetContext {
  id: string;
  title: string;
  params: SearchItem['params'];
  isAdmin: boolean;
  isPlatform: boolean;
  isPlatformAdmin: boolean;
  isStudent: boolean;
}

type Resolver = (context: TargetContext) => SearchRoute | null;

const examSessions = () => route('ExamSessions', undefined);

const RESOLVERS: Partial<Record<SearchTargetValue, Resolver>> = {
  // School: people
  [T.STUDENT_PROFILE]: ({ id }) => route('StudentDetail', { id }),
  [T.STUDENT_ATTENDANCE]: ({ params }) =>
    route('AttendanceMark', { classId: params[P.CLASS] }),
  [T.STUDENT_MARKS]: examSessions,
  [T.STUDENT_FEES]: ({ params }) =>
    route('FeeStudentFees', { class_public_id: params[P.CLASS] }),
  [T.TEACHER_PROFILE]: ({ id }) => route('TeacherDetail', { id }),
  [T.TEACHER_TIMETABLE]: ({ params }) =>
    route('TimetableTeacher', { teacherId: params[P.USER] }),
  [T.TEACHER_LEAVE]: () => route('LeaveApprovals', undefined),
  [T.LEAVE_REQUEST]: () => route('LeaveApprovals', undefined),
  [T.LEAVE_BALANCE]: () => route('LeaveManageBalances', undefined),
  [T.MY_LEAVE]: ({ isStudent }) =>
    isStudent
      ? route('StudentLeave', undefined)
      : route('LeaveMyRequests', undefined),
  [T.COMPLAINT]: ({ id }) => route('FeedbackDetail', { id }),

  // School: classes
  [T.CLASS_DETAIL]: ({ id }) => route('ClassDetail', { id }),
  [T.CLASS_ATTENDANCE]: ({ id }) => route('AttendanceMark', { classId: id }),
  [T.CLASS_STUDENTS]: ({ id, title }) =>
    route('Students', { class_id: id, class_name: title }),
  [T.CLASS_TIMETABLE]: ({ id }) => route('Timetable', { classId: id }),

  // School: records
  [T.HOMEWORK_DETAIL]: ({ id, isStudent }) =>
    isStudent
      ? route('StudentHomeworkDetail', { id })
      : route('HomeworkDetail', { id }),
  [T.EXAM_DETAIL]: ({ id, params }) =>
    params[P.SESSION]
      ? route('ExamMarks', {
          sessionId: params[P.SESSION],
          classId: params[P.CLASS],
          examId: id,
        })
      : examSessions(),
  // Marks entry reads the exam's own maximum once it loads.
  [T.EXAM_MARKS]: ({ id, params }) =>
    params[P.SESSION] && params[P.CLASS]
      ? route('ExamEnterMarks', {
          examId: id,
          sessionId: params[P.SESSION],
          classId: params[P.CLASS],
        })
      : examSessions(),
  [T.EXAM_SESSION_RESULTS]: ({ id }) => route('StudentExamDetail', { id }),
  [T.FEE_RECEIPT]: ({ id }) => route('FeePayments', { highlight: id }),
  // The parent/student Fees tab, which opens this payment's receipt.
  [T.MY_FEE_RECEIPT]: ({ id }) =>
    route('Tabs', { screen: 'Fees', params: { receipt: id } }),
  // Admins get delivery details; everyone else the announcement as sent to them.
  [T.ANNOUNCEMENT]: ({ id }) => route('AnnouncementDetail', { publicId: id }),
  // The store is the school admin's (the server sends cart lines to no one else).
  [T.STORE_CART]: ({ isAdmin }) =>
    isAdmin ? route('StoreCart', undefined) : null,
  [T.STORE_ORDER]: ({ id, isAdmin }) =>
    isAdmin ? route('StoreOrderDetail', { orderId: id }) : null,

  // Platform console
  [T.PLATFORM_SCHOOL]: ({ id, isPlatform }) =>
    isPlatform ? route('PlatformSchool', { id }) : null,
  // The app has no admin page yet: open the admin's school (its principal card).
  [T.PLATFORM_SCHOOL_ADMIN]: ({ params, isPlatform }) =>
    isPlatform && params[P.SCHOOL]
      ? route('PlatformSchool', { id: params[P.SCHOOL] })
      : null,
  [T.PLATFORM_SCHOOL_TICKETS]: ({ id, title }) =>
    route('PlatformSchoolComplaints', { id, name: title }),
  [T.PLATFORM_SCHOOL_ORDERS]: ({ id, title }) =>
    route('PlatformSchoolOrders', { id, name: title }),
  [T.PLATFORM_STAFF]: ({ id }) => route('PlatformStaffMember', { id }),
  [T.PLATFORM_TICKET]: ({ id }) => route('PlatformComplaint', { id }),
  [T.PLATFORM_ORDER]: ({ id }) => route('PlatformOrder', { id }),
  // EduCard admins only (the server sends these to no one else). The app's catalog is
  // view only, with no page per product.
  [T.PLATFORM_PRODUCT]: ({ isPlatformAdmin }) =>
    isPlatformAdmin ? route('PlatformStoreCatalog', undefined) : null,
  [T.PLATFORM_MASTER_RECORD]: ({ id, params, isPlatformAdmin }) =>
    isPlatformAdmin && params[P.MASTER]
      ? route('PlatformMasterRecord', {
          masterKey: params[P.MASTER],
          recordId: id,
        })
      : null,
};

/**
 * The screen for one target of one result, or null when this role has none. A screen the
 * role has not registered would not open, so it gets no action.
 */
export function resolveSearchRoute(
  target: SearchTargetValue,
  item: Pick<SearchItem, 'id' | 'title' | 'params'>,
  role: string | undefined,
): SearchRoute | null {
  const resolver = RESOLVERS[target];
  if (!resolver) {
    return null;
  }
  const normalized = role?.toLowerCase() ?? '';
  const destination = resolver({
    id: item.id,
    title: item.title,
    params: item.params,
    isAdmin: normalized === USER_ROLES.ADMIN,
    isPlatform: isPlatformRole(normalized),
    isPlatformAdmin: normalized === USER_ROLES.EDUCARD_ADMIN,
    isStudent: STUDENT_ROLES.has(normalized),
  });
  return destination && canOpenScreen(role, destination.screen)
    ? destination
    : null;
}
