/**
 * Notification inbox, push preferences and push devices, used by web and mobile. Every
 * route touches only the signed-in user's own rows.
 */

import type { AxiosInstance } from "axios";
import type {
  DeviceRegistration,
  NotificationListFilters,
} from "../types/notification";
import { bodyOf } from "./request";

const INBOX = "/notifications/inbox/";
const PREFERENCES = "/notifications/push-preferences/";

export const NOTIFICATION_URLS = {
  inbox: INBOX,
  unreadCount: `${INBOX}unread-count/`,
  read: (id: string) => `${INBOX}${id}/read/`,
  unread: (id: string) => `${INBOX}${id}/unread/`,
  readAll: `${INBOX}read-all/`,
  item: (id: string) => `${INBOX}${id}/`,
  restore: (id: string) => `${INBOX}${id}/restore/`,
  deleteRead: `${INBOX}delete-read/`,
  preferences: PREFERENCES,
  resetPreferences: `${PREFERENCES}reset/`,
  devices: "/notifications/devices/",
  unregisterDevice: "/notifications/devices/unregister/",
};

/** Query params for the inbox list: "all" sends no status filter. */
export function inboxParams(
  filters: NotificationListFilters = {},
  page = 1,
): Record<string, string | number> {
  const params: Record<string, string | number> = { page };
  if (filters.status && filters.status !== "all") {
    params.status = filters.status;
  }
  if (filters.category) {
    params.category = filters.category;
  }
  return params;
}

export function createNotificationsApi(client: AxiosInstance) {
  return {
    list: <T>(filters?: NotificationListFilters, page = 1) =>
      bodyOf<T>(client.get(INBOX, { params: inboxParams(filters, page) })),
    unreadCount: <T>() => bodyOf<T>(client.get(NOTIFICATION_URLS.unreadCount)),
    markRead: (id: string) => client.post(NOTIFICATION_URLS.read(id)),
    markUnread: (id: string) => client.post(NOTIFICATION_URLS.unread(id)),
    markAllRead: <T>(category?: string) =>
      bodyOf<T>(
        client.post(NOTIFICATION_URLS.readAll, category ? { category } : {}),
      ),
    remove: (id: string) => client.delete(NOTIFICATION_URLS.item(id)),
    restore: (id: string) => client.post(NOTIFICATION_URLS.restore(id)),
    deleteRead: <T>() => bodyOf<T>(client.post(NOTIFICATION_URLS.deleteRead)),
    preferences: <T>() => bodyOf<T>(client.get(PREFERENCES)),
    updatePreferences: <T>(changes: Record<string, boolean>) =>
      bodyOf<T>(client.patch(PREFERENCES, changes)),
    resetPreferences: <T>() =>
      bodyOf<T>(client.post(NOTIFICATION_URLS.resetPreferences)),
    registerDevice: (device: DeviceRegistration) =>
      client.post(NOTIFICATION_URLS.devices, device),
    unregisterDevice: (token: string) =>
      client.post(NOTIFICATION_URLS.unregisterDevice, { token }),
  };
}

export type NotificationsApi = ReturnType<typeof createNotificationsApi>;
