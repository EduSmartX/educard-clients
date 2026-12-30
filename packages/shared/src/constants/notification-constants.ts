/**
 * Notification inbox constants shared by web and mobile: tile colours per category,
 * timings and texts. Labels and defaults come from the API, so a new category needs no
 * app release (it gets the default colour and a plain bell icon).
 */

export interface NotificationTone {
  bg: string;
  fg: string;
}

export const NOTIFICATION_DEFAULT_TONE: NotificationTone = {
  bg: "#E0E7FF",
  fg: "#3730A3",
};

export const NOTIFICATION_CATEGORY_TONES: Record<string, NotificationTone> = {
  announcements: { bg: "#FEF3C7", fg: "#92400E" },
  homework: { bg: "#DBEAFE", fg: "#1E40AF" },
  exams: { bg: "#EDE9FE", fg: "#5B21B6" },
  attendance: { bg: "#DCFCE7", fg: "#166534" },
  fees: { bg: "#FCE7F3", fg: "#9D174D" },
  leave: { bg: "#CFFAFE", fg: "#155E75" },
  work_policy: { bg: "#FFEDD5", fg: "#9A3412" },
  timesheets: { bg: "#E0F2FE", fg: "#075985" },
  store_orders: { bg: "#F3E8FF", fg: "#6B21A8" },
  id_card_approvals: { bg: "#E0E7FF", fg: "#3730A3" },
  support_tickets: { bg: "#F1F5F9", fg: "#334155" },
  account_security: { bg: "#FEE2E2", fg: "#991B1B" },
  school_security: { bg: "#FEE2E2", fg: "#991B1B" },
  platform_security: { bg: "#FEE2E2", fg: "#991B1B" },
  console_complaints: { bg: "#F1F5F9", fg: "#334155" },
  console_orders: { bg: "#F3E8FF", fg: "#6B21A8" },
  console_id_cards: { bg: "#E0E7FF", fg: "#3730A3" },
  console_schools: { bg: "#DCFCE7", fg: "#166534" },
};

export const SECURITY_NOTIFICATION_CATEGORIES = [
  "account_security",
  "school_security",
  "platform_security",
] as const;

export const NOTIFICATION_CONFIG = {
  PAGE_SIZE: 20,
  /** Refetch the unread count this often while the app or tab is in view. */
  UNREAD_POLL_MS: 60_000,
  /** How long the "Undo" toast after a delete stays up. */
  UNDO_MS: 5_000,
  /** Highest number the badge shows before "9+". */
  BADGE_MAX: 9,
  /** "Not now" on the turn-on prompt hides it for this long. */
  PROMPT_SNOOZE_DAYS: 14,
} as const;

export const NOTIFICATION_TEXT = {
  TITLE: "Notifications",
  SETTINGS_TITLE: "Notification settings",
  ALL: "All",
  UNREAD: "Unread",
  MARK_ALL_READ: "Mark all read",
  MARK_READ: "Mark as read",
  MARK_UNREAD: "Mark as unread",
  DELETE: "Delete",
  DELETED: "Notification deleted",
  UNDO: "Undo",
  CLEAR_READ: "Clear read notifications",
  VIEW_ALL: "View all",
  SETTINGS: "Settings",
  EMPTY_ALL:
    "No notifications yet. You'll see homework, exams, fees and school news here.",
  EMPTY_UNREAD: "You're all caught up",
  RETENTION: "Notifications are kept for 30 days.",
  ALWAYS_ON: "Always on",
  RESET_DEFAULTS: "Reset to defaults",
  SCHOOL_PUSH_OFF:
    "Your school has turned push notifications off. You'll still see everything here.",
  SECURITY_NOTE:
    "Security alerts always come through, even if your school turns push notifications off.",
  PUSH_SECTION: "Push notifications",
  PUSH_SECTION_HINT:
    "Choose what reaches your phone or browser. The inbox always keeps everything.",
  TURN_ON_TITLE: "Turn on notifications",
  TURN_ON_BODY:
    "Get homework, exam results, fee reminders and security alerts as they happen.",
  TURN_ON: "Turn on",
  NOT_NOW: "Not now",
  DESKTOP_TURN_ON: "Turn on desktop notifications",
  DESKTOP_ON: "Desktop notifications are on for this browser",
  DESKTOP_BLOCKED:
    "Notifications are blocked for this site. Allow them in your browser's site settings (on macOS and Windows, the browser itself must also be allowed to show notifications).",
  DESKTOP_UNSUPPORTED:
    "This browser can't show notifications. On iPhone, use the EduCard app.",
  LOAD_ERROR: "Couldn't load notifications. Pull to try again.",
  UPDATE_ERROR: "Couldn't update. Please try again.",
} as const;

export const NOTIFICATION_GROUP_LABELS = {
  today: "Today",
  yesterday: "Yesterday",
  week: "This week",
  older: "Older",
} as const;

export function notificationTone(category: string): NotificationTone {
  return NOTIFICATION_CATEGORY_TONES[category] ?? NOTIFICATION_DEFAULT_TONE;
}

export function isSecurityNotification(category: string): boolean {
  return (SECURITY_NOTIFICATION_CATEGORIES as readonly string[]).includes(
    category,
  );
}

/** "" at zero, the number up to BADGE_MAX, then "9+". */
export function notificationBadgeText(count: number): string {
  if (!count || count < 1) {
    return "";
  }
  return count > NOTIFICATION_CONFIG.BADGE_MAX
    ? `${NOTIFICATION_CONFIG.BADGE_MAX}+`
    : String(count);
}
