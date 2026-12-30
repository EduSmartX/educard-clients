/**
 * Maps a notification's `target` (a screen key from the API) to a web path for the
 * signed-in role. Null means this role has no page for it, and the inbox row just opens.
 */
import { USER_ROLES, type NotificationItem } from '@educard/shared';
import { ROUTES } from '@/constants/app-config';

interface TargetContext {
  id: string;
  data: Record<string, unknown>;
  isAdmin: boolean;
  isTeacher: boolean;
  isStudent: boolean;
  isStaff: boolean;
}

type Resolver = (context: TargetContext) => string | null;

function fill(path: string, value: string): string {
  return path.replace(/:[A-Za-z]+/, encodeURIComponent(value));
}

function withQuery(path: string, query: Record<string, unknown>): string {
  const search = new URLSearchParams(
    Object.entries(query).filter((entry): entry is [string, string] => {
      const value = entry[1];
      return typeof value === 'string' && value !== '';
    })
  ).toString();
  return search ? `${path}?${search}` : path;
}

const RESOLVERS: Record<string, Resolver> = {
  announcement_detail: ({ id, isAdmin, isStudent }) => {
    if (!id) {
      return null;
    }
    if (isAdmin) {
      return fill(ROUTES.ANNOUNCEMENT_DETAIL, id);
    }
    return fill(
      isStudent ? ROUTES.STUDENT.ANNOUNCEMENT_DETAIL : ROUTES.EMPLOYEE.ANNOUNCEMENT_DETAIL,
      id
    );
  },
  homework_detail: ({ id, isStudent }) =>
    id ? fill(isStudent ? ROUTES.STUDENT.HOMEWORK_DETAIL : ROUTES.HOMEWORK_VIEW, id) : null,
  homework_list: ({ isStudent, isAdmin, isTeacher }) => {
    if (isStudent) {
      return ROUTES.STUDENT.HOMEWORK;
    }
    return isAdmin || isTeacher ? ROUTES.HOMEWORK : null;
  },
  exam_schedule: ({ id, isStudent, isStaff }) => {
    if (isStudent) {
      return ROUTES.STUDENT.EXAMS;
    }
    return isStaff && id ? fill(ROUTES.EXAM_SESSIONS_VIEW, id) : null;
  },
  exam_results: ({ isStudent }) => (isStudent ? ROUTES.STUDENT.EXAMS : null),
  attendance: ({ isStudent, isAdmin, isTeacher }) => {
    if (isStudent) {
      return ROUTES.STUDENT.ATTENDANCE;
    }
    if (isAdmin) {
      return ROUTES.ATTENDANCE.MARK;
    }
    return isTeacher ? ROUTES.EMPLOYEE.ATTENDANCE.MARK : null;
  },
  fee_detail: ({ id, isStudent, isAdmin }) => {
    if (isStudent) {
      return ROUTES.STUDENT.FEE;
    }
    return isAdmin && id ? fill(ROUTES.FEES.STUDENT_FEES_VIEW, id) : null;
  },
  leave_approvals: ({ isAdmin, isTeacher }) => {
    if (isAdmin) {
      return ROUTES.LEAVE.REVIEWS;
    }
    return isTeacher ? ROUTES.EMPLOYEE.LEAVE.REVIEWS : null;
  },
  my_leave: ({ isAdmin, isStudent }) => {
    if (isStudent) {
      return ROUTES.STUDENT.LEAVE;
    }
    return isAdmin ? ROUTES.LEAVE.DASHBOARD : ROUTES.EMPLOYEE.LEAVE.DASHBOARD;
  },
  holidays: ({ isAdmin, isStudent }) => {
    if (isAdmin) {
      return ROUTES.HOLIDAYS;
    }
    return isStudent ? ROUTES.STUDENT.HOLIDAYS : ROUTES.EMPLOYEE.HOLIDAYS;
  },
  my_timesheets: ({ isAdmin, isTeacher }) => {
    if (isAdmin) {
      return ROUTES.ATTENDANCE.TIMESHEET;
    }
    return isTeacher ? ROUTES.EMPLOYEE.ATTENDANCE.TIMESHEET : null;
  },
  profile: () => ROUTES.PROFILE,
  // The web has no page per order: the Orders list, filtered to this order's number.
  order_detail: ({ data, isAdmin }) =>
    isAdmin ? withQuery(ROUTES.STORE.ORDERS, { search: data.order_number }) : null,
  // A proof to approve opens that proof; a corrections request opens the review list.
  id_card_review: ({ id, isAdmin, isTeacher }) => {
    if (!isAdmin && !isTeacher) {
      return null;
    }
    return id ? fill(ROUTES.STORE.PROOF, id) : ROUTES.ID_CARD_REVIEW;
  },
  support_ticket: ({ id }) => (id ? fill(ROUTES.FEEDBACK_DETAIL, id) : ROUTES.FEEDBACK),
  console_ticket: ({ id }) =>
    id ? fill(ROUTES.PLATFORM.FEEDBACK_TICKET, id) : ROUTES.PLATFORM.FEEDBACK,
  console_order: ({ id }) => (id ? fill(ROUTES.PLATFORM.ORDER, id) : ROUTES.PLATFORM.ORDERS),
  console_proof: ({ data }) => {
    const orderId = typeof data.order_id === 'string' ? data.order_id : '';
    const itemId = typeof data.item_id === 'string' ? data.item_id : '';
    if (!orderId) {
      return ROUTES.PLATFORM.ORDERS;
    }
    return itemId
      ? fill(fill(ROUTES.PLATFORM.ORDER_LINE, orderId), itemId)
      : fill(ROUTES.PLATFORM.ORDER, orderId);
  },
  console_school: ({ id }) =>
    id ? fill(ROUTES.PLATFORM.ORGANIZATION, id) : ROUTES.PLATFORM.ORGANIZATIONS,
};

/** The web path a notification opens for this role, or null to stay in the inbox. */
export function resolveNotificationPath(
  item: Pick<NotificationItem, 'target' | 'target_id' | 'data'>,
  role: string | undefined
): string | null {
  const resolver = RESOLVERS[item.target];
  if (!resolver) {
    return null;
  }
  const isAdmin = role === USER_ROLES.ADMIN;
  const isTeacher = role === USER_ROLES.TEACHER;
  return resolver({
    id: item.target_id,
    data: item.data ?? {},
    isAdmin,
    isTeacher,
    isStudent: role === USER_ROLES.STUDENT,
    isStaff: isAdmin || isTeacher || role === USER_ROLES.SCHOOL_STAFF,
  });
}
