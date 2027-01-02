/**
 * Notification inbox and push types, as the backend returns them under
 * `/api/notifications/`.
 */

export type NotificationCategoryKey =
  | "announcements"
  | "homework"
  | "exams"
  | "attendance"
  | "fees"
  | "leave"
  | "work_policy"
  | "timesheets"
  | "store_orders"
  | "id_card_approvals"
  | "support_tickets"
  | "account_security"
  | "school_security"
  | "platform_security"
  | "console_complaints"
  | "console_orders"
  | "console_id_cards"
  | "console_schools";

/** Screen the app opens when a notification is tapped; unknown keys open the inbox. */
export type NotificationTarget =
  | "announcement_detail"
  | "homework_detail"
  | "homework_list"
  | "exam_schedule"
  | "exam_results"
  | "attendance"
  | "fee_detail"
  | "leave_approvals"
  | "my_leave"
  | "holidays"
  | "my_timesheets"
  | "profile"
  | "order_detail"
  | "id_card_review"
  | "support_ticket"
  | "console_ticket"
  | "console_order"
  | "console_proof"
  | "console_school"
  | "teacher_detail"
  | "";

export interface NotificationItem {
  /** The recipient row's id: read, delete and restore use it. */
  id: string;
  category: NotificationCategoryKey | string;
  event_type: string;
  title: string;
  body: string;
  target: NotificationTarget | string;
  target_id: string;
  data: Record<string, unknown>;
  created_at: string;
  read: boolean;
}

export type NotificationStatusFilter = "all" | "unread";

export interface NotificationListFilters {
  status?: NotificationStatusFilter;
  category?: string;
}

export interface PushPreferenceCategory {
  key: NotificationCategoryKey | string;
  label: string;
  description: string;
  enabled: boolean;
  is_default: boolean;
  required: boolean;
}

export interface PushPreferences {
  school_push_enabled: boolean;
  categories: PushPreferenceCategory[];
}

export type DevicePlatform = "android" | "ios" | "web";

export interface DeviceRegistration {
  token: string;
  platform: DevicePlatform;
  app_version?: string;
  device_label?: string;
}

/** The `data` block of a push message (all values are strings). */
export interface PushData {
  notification_id?: string;
  category?: string;
  target?: string;
  target_id?: string;
  extra?: string;
}
