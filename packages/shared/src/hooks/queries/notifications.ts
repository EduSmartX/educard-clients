/**
 * Shared React Query definitions for the notification inbox. Web and mobile pass these
 * to their own `useQuery` / `useInfiniteQuery` and use the cache helpers for optimistic
 * read, unread and delete updates, so both apps behave the same:
 *
 * ```
 * const queries = createNotificationQueries(notificationsApi);
 * const { data } = useQuery(queries.unreadCount());
 * ```
 */

import type { NotificationsApi } from "../../api/notifications";
import { NOTIFICATION_CONFIG } from "../../constants/notification-constants";
import { QueryKeys } from "../../constants/query-keys";
import type { PaginatedResponse } from "../../types/api";
import type { ApiDetailResponse } from "../../types/common";
import type {
  NotificationItem,
  NotificationListFilters,
  PushPreferences,
} from "../../types/notification";

export type NotificationPage = PaginatedResponse<NotificationItem>;

/** The cached shape of one inbox list (React Query's infinite data). */
export interface NotificationPages {
  pages: NotificationPage[];
  pageParams: unknown[];
}

interface CountOptions {
  enabled?: boolean;
  /** Poll while the app or tab is in view (React Query pauses it when hidden). */
  poll?: boolean;
}

export function createNotificationQueries(api: NotificationsApi) {
  return {
    unreadCount: ({ enabled = true, poll = true }: CountOptions = {}) => ({
      queryKey: QueryKeys.NOTIFICATIONS.UNREAD_COUNT,
      queryFn: () => api.unreadCount<ApiDetailResponse<{ count: number }>>(),
      select: (response: ApiDetailResponse<{ count: number }>) =>
        response.data?.count ?? 0,
      enabled,
      refetchInterval: poll
        ? NOTIFICATION_CONFIG.UNREAD_POLL_MS
        : (false as const),
      refetchOnWindowFocus: true,
      staleTime: 15_000,
    }),

    list: (filters: NotificationListFilters = {}, enabled = true) => ({
      queryKey: QueryKeys.NOTIFICATIONS.LIST(filters),
      queryFn: ({ pageParam }: { pageParam: number }) =>
        api.list<NotificationPage>(filters, pageParam),
      initialPageParam: 1,
      getNextPageParam: (last: NotificationPage) =>
        last.pagination?.has_next
          ? last.pagination.current_page + 1
          : undefined,
      enabled,
      staleTime: 15_000,
    }),

    preferences: (enabled = true) => ({
      queryKey: QueryKeys.NOTIFICATIONS.PREFERENCES,
      queryFn: () => api.preferences<ApiDetailResponse<PushPreferences>>(),
      select: (response: ApiDetailResponse<PushPreferences>) => response.data,
      enabled,
    }),
  };
}

export type NotificationQueries = ReturnType<typeof createNotificationQueries>;

/** Every item of a cached list, in order. */
export function flattenNotificationPages(
  data: NotificationPages | undefined,
): NotificationItem[] {
  return data?.pages.flatMap((page) => page.data ?? []) ?? [];
}

function mapPages(
  data: NotificationPages | undefined,
  change: (items: NotificationItem[]) => NotificationItem[],
): NotificationPages | undefined {
  if (!data) {
    return data;
  }
  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      data: change(page.data ?? []),
    })),
  };
}

/** Sets read on one item (or every item when id is omitted) in a cached list. */
export function setNotificationRead(
  data: NotificationPages | undefined,
  read: boolean,
  id?: string,
): NotificationPages | undefined {
  return mapPages(data, (items) =>
    items.map((item) =>
      id === undefined || item.id === id ? { ...item, read } : item,
    ),
  );
}

/** Removes one item from a cached list. */
export function removeNotification(
  data: NotificationPages | undefined,
  id: string,
): NotificationPages | undefined {
  return mapPages(data, (items) => items.filter((item) => item.id !== id));
}

/** Removes every read item from a cached list (after "Clear read"). */
export function removeReadNotifications(
  data: NotificationPages | undefined,
): NotificationPages | undefined {
  return mapPages(data, (items) => items.filter((item) => !item.read));
}

/** Puts an item back where it was (Undo after a delete), newest first. */
export function restoreNotification(
  data: NotificationPages | undefined,
  item: NotificationItem,
): NotificationPages | undefined {
  if (!data || data.pages.length === 0) {
    return data;
  }
  if (flattenNotificationPages(data).some((each) => each.id === item.id)) {
    return data;
  }
  const pages = data.pages.map((page) => ({
    ...page,
    data: [...(page.data ?? [])],
  }));
  const target =
    pages.find((page) =>
      page.data.some((each) => each.created_at <= item.created_at),
    ) ?? pages[pages.length - 1];
  const index = target.data.findIndex(
    (each) => each.created_at <= item.created_at,
  );
  target.data.splice(index === -1 ? target.data.length : index, 0, item);
  return { ...data, pages };
}

/** Moves an unread count by `delta`, never below zero. */
export function shiftUnreadCount(
  data: ApiDetailResponse<{ count: number }> | undefined,
  delta: number,
): ApiDetailResponse<{ count: number }> | undefined {
  if (!data) {
    return data;
  }
  return {
    ...data,
    data: { count: Math.max(0, (data.data?.count ?? 0) + delta) },
  };
}
