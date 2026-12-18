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

const STUDENT_ROLES: readonly string[] = [
  USER_ROLES.STUDENT,
  USER_ROLES.PARENT,
];

/** The screen for one target of one result, or null when this role has none. */
export function resolveSearchRoute(
  target: SearchTargetValue,
  item: Pick<SearchItem, 'id' | 'title' | 'params'>,
  role: string | undefined,
): SearchRoute | null {
  const { id, title, params } = item;
  const normalized = role?.toLowerCase();
  const isAdmin = normalized === USER_ROLES.ADMIN;
  const isPlatformAdmin = normalized === USER_ROLES.EDUCARD_ADMIN;
  const isStudent = STUDENT_ROLES.includes(normalized ?? '');
  const session = params[P.SESSION];
  const classId = params[P.CLASS];

  switch (target) {
    // School: people
    case T.STUDENT_PROFILE:
      return route('StudentDetail', { id });
    case T.STUDENT_ATTENDANCE:
    case T.CLASS_ATTENDANCE:
      return route('AttendanceMark', undefined);
    case T.STUDENT_MARKS:
      return route('ExamSessions', undefined);
    case T.STUDENT_FEES:
      return route('FeeStudentFees', { class_public_id: classId });
    case T.TEACHER_PROFILE:
      return route('TeacherDetail', { id });
    case T.TEACHER_TIMETABLE:
      return route('TimetableTeacher', undefined);
    case T.TEACHER_LEAVE:
    case T.LEAVE_REQUEST:
      return route('LeaveApprovals', undefined);

    // School: classes
    case T.CLASS_DETAIL:
      return route('ClassDetail', { id });
    case T.CLASS_STUDENTS:
      return route('Students', { class_id: id, class_name: title });
    case T.CLASS_TIMETABLE:
      return route('Timetable', { classId: id });

    // School: records
    case T.HOMEWORK_DETAIL:
      return isStudent
        ? route('StudentHomeworkDetail', { id })
        : route('HomeworkDetail', { id });
    case T.EXAM_DETAIL:
      return session
        ? route('ExamMarks', { sessionId: session, classId, examId: id })
        : route('ExamSessions', undefined);
    case T.EXAM_MARKS:
      return session && classId
        ? route('ExamEnterMarks', {
            examId: id,
            sessionId: session,
            classId,
          })
        : route('ExamSessions', undefined);
    case T.EXAM_SESSION_RESULTS:
      return route('StudentExamDetail', { id });
    case T.FEE_RECEIPT:
      return route('FeePayments', { highlight: id });
    case T.ANNOUNCEMENT:
      return isAdmin
        ? route('AnnouncementDetail', { publicId: id })
        : route('Announcements', undefined);
    case T.STORE_CART:
      // The store is the school admin's (the server sends cart lines to no one else).
      return isAdmin ? route('StoreCart', undefined) : null;

    // Platform console
    case T.PLATFORM_SCHOOL:
      return isPlatformRole(normalized)
        ? route('PlatformSchool', { id })
        : null;
    case T.PLATFORM_SCHOOL_ADMIN:
      // The app has no admin page yet: open the admin's school (its principal card).
      return isPlatformRole(normalized) && params[P.SCHOOL]
        ? route('PlatformSchool', { id: params[P.SCHOOL] })
        : null;
    case T.PLATFORM_SCHOOL_TICKETS:
      return route('PlatformSchoolComplaints', { id, name: title });
    case T.PLATFORM_SCHOOL_ORDERS:
      return route('PlatformSchoolOrders', { id, name: title });
    case T.PLATFORM_STAFF:
      return route('PlatformStaffMember', { id });
    case T.PLATFORM_TICKET:
      return route('PlatformComplaint', { id });
    case T.PLATFORM_ORDER:
      return route('PlatformOrder', { id });
    // EduCard admins only (the server sends these to no one else). The app's catalog is
    // view only, with no page per product.
    case T.PLATFORM_PRODUCT:
      return isPlatformAdmin ? route('PlatformStoreCatalog', undefined) : null;
    case T.PLATFORM_MASTER_RECORD:
      return isPlatformAdmin && params[P.MASTER]
        ? route('PlatformMasterRecord', {
            masterKey: params[P.MASTER],
            recordId: id,
          })
        : null;
    default:
      return null;
  }
}
