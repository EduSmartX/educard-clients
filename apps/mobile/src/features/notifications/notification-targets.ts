/**
 * Maps a notification's `target` (a screen key from the API) to a stack screen and its
 * params for the signed-in role. Null means this role has no screen for it, and the
 * entry just shows in the inbox.
 */

import {
  isPlatformRole,
  USER_ROLES,
  type NotificationItem,
} from '@educard/shared';

import { canOpenScreen } from '@/navigation/screen-roles';
import type { SharedStackParamList } from '@/navigation/types';

export type NotificationRoute = {
  [K in keyof SharedStackParamList]: {
    screen: K;
    params: SharedStackParamList[K];
  };
}[keyof SharedStackParamList];

const route = <K extends keyof SharedStackParamList>(
  screen: K,
  params: SharedStackParamList[K],
): NotificationRoute => ({ screen, params }) as NotificationRoute;

interface TargetContext {
  id: string;
  data: Record<string, unknown>;
  isAdmin: boolean;
  isStudent: boolean;
  isPlatform: boolean;
}

type Resolver = (context: TargetContext) => NotificationRoute | null;

const text = (value: unknown): string =>
  typeof value === 'string' ? value : '';

const RESOLVERS: Record<string, Resolver> = {
  announcement_detail: ({ id }) =>
    id ? route('AnnouncementDetail', { publicId: id }) : null,
  homework_detail: ({ id, isStudent }) => {
    if (!id) {
      return null;
    }
    return isStudent
      ? route('StudentHomeworkDetail', { id })
      : route('HomeworkDetail', { id });
  },
  homework_list: ({ isStudent }) =>
    isStudent
      ? route('StudentAcademicsTask', { task: 'homework' })
      : route('HomeworkList', undefined),
  exam_schedule: ({ isStudent }) =>
    isStudent
      ? route('StudentAcademicsTask', { task: 'exams' })
      : route('ExamSessions', undefined),
  exam_results: ({ id, isStudent }) => {
    if (!isStudent) {
      return null;
    }
    return id
      ? route('StudentExamDetail', { id })
      : route('StudentAcademicsTask', { task: 'marks' });
  },
  attendance: ({ isStudent }) =>
    isStudent
      ? route('Tabs', { screen: 'Attendance' })
      : route('AttendanceMark', undefined),
  fee_detail: ({ id, isStudent, isAdmin }) => {
    if (isStudent) {
      return route('Tabs', { screen: 'Fees' });
    }
    return isAdmin && id ? route('FeeStudentDetail', { id }) : null;
  },
  leave_approvals: () => route('LeaveApprovals', undefined),
  my_leave: ({ isStudent }) =>
    isStudent
      ? route('StudentLeave', undefined)
      : route('LeaveMyRequests', undefined),
  holidays: () => route('Holidays', undefined),
  my_timesheets: () => route('TimesheetMySubmissions', undefined),
  profile: () => route('Profile', undefined),
  order_detail: ({ id }) =>
    id ? route('StoreOrderDetail', { orderId: id }) : null,
  // A proof to approve opens that proof; a corrections request opens the review list.
  id_card_review: ({ id }) =>
    id
      ? route('StoreProofReview', { proofId: id })
      : route('IdCardReview', undefined),
  support_ticket: ({ id }) =>
    id ? route('FeedbackDetail', { id }) : route('Feedback', undefined),
  console_ticket: ({ id, isPlatform }) =>
    isPlatform && id ? route('PlatformComplaint', { id }) : null,
  console_order: ({ id, isPlatform }) =>
    isPlatform && id ? route('PlatformOrder', { id }) : null,
  console_proof: ({ data, isPlatform }) =>
    isPlatform && text(data.order_id)
      ? route('PlatformOrder', { id: text(data.order_id) })
      : null,
  console_school: ({ id, isPlatform }) =>
    isPlatform && id ? route('PlatformSchool', { id }) : null,
  teacher_detail: ({ id, isAdmin }) =>
    isAdmin && id ? route('TeacherDetail', { id }) : null,
};

/** Navigates to a resolved route (typed navigate() cannot take the union directly). */
export function goToNotificationRoute(
  navigation: { navigate: (...args: never[]) => void },
  destination: NotificationRoute,
): void {
  (navigation.navigate as (screen: string, params?: object) => void)(
    destination.screen,
    destination.params ?? undefined,
  );
}

/** The screen a notification opens for this role, or null to stay in the inbox. */
export function resolveNotificationRoute(
  item: Pick<NotificationItem, 'target' | 'target_id' | 'data'>,
  role: string | undefined,
): NotificationRoute | null {
  const resolver = RESOLVERS[item.target];
  if (!resolver) {
    return null;
  }
  const normalized = role?.toLowerCase() ?? '';
  const destination = resolver({
    id: item.target_id,
    data: item.data ?? {},
    isAdmin: normalized === USER_ROLES.ADMIN,
    isStudent: normalized === USER_ROLES.STUDENT,
    isPlatform: isPlatformRole(normalized),
  });
  return destination && canOpenScreen(role, destination.screen)
    ? destination
    : null;
}
