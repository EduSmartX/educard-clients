/**
 * Inbox hooks: the unread count, the paged list, push preferences, and the read / unread /
 * delete actions. Actions change every cached list and the count at once, then refetch,
 * so the bell, the dropdown and the page agree without waiting for the server.
 */
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  NOTIFICATION_TEXT,
  QueryKeys,
  getErrorMessage,
  removeNotification,
  removeReadNotifications,
  restoreNotification,
  setNotificationRead,
  shiftUnreadCount,
  type ApiDetailResponse,
  type NotificationItem,
  type NotificationListFilters,
  type NotificationPages,
  type PushPreferences,
} from '@educard/shared';
import { notificationQueries, notificationsApi } from '../api/notifications-api';

type CountResponse = ApiDetailResponse<{ count: number }>;

const LISTS_KEY = ['notifications', 'list'] as const;

export function useUnreadCount(enabled = true) {
  return useQuery(notificationQueries.unreadCount({ enabled }));
}

export function useNotificationList(filters: NotificationListFilters = {}, enabled = true) {
  return useInfiniteQuery(notificationQueries.list(filters, enabled));
}

export function usePushPreferences() {
  return useQuery(notificationQueries.preferences());
}

function updateLists(
  queryClient: QueryClient,
  change: (data: NotificationPages | undefined) => NotificationPages | undefined
) {
  queryClient.setQueriesData<NotificationPages>({ queryKey: LISTS_KEY }, change);
}

function shiftCount(queryClient: QueryClient, delta: number) {
  queryClient.setQueryData<CountResponse>(QueryKeys.NOTIFICATIONS.UNREAD_COUNT, (data) =>
    shiftUnreadCount(data, delta)
  );
}

function refresh(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: QueryKeys.NOTIFICATIONS.ALL });
}

function failed(queryClient: QueryClient) {
  toast.error(NOTIFICATION_TEXT.UPDATE_ERROR);
  refresh(queryClient);
}

/** Read, unread, delete (with Undo), mark all read and clear read. */
export function useNotificationActions() {
  const queryClient = useQueryClient();

  const markRead = useMutation({
    mutationFn: (item: NotificationItem) => notificationsApi.markRead(item.id),
    onMutate: (item) => {
      if (!item.read) {
        updateLists(queryClient, (data) => setNotificationRead(data, true, item.id));
        shiftCount(queryClient, -1);
      }
    },
    onError: () => failed(queryClient),
  });

  const markUnread = useMutation({
    mutationFn: (item: NotificationItem) => notificationsApi.markUnread(item.id),
    onMutate: (item) => {
      if (item.read) {
        updateLists(queryClient, (data) => setNotificationRead(data, false, item.id));
        shiftCount(queryClient, 1);
      }
    },
    onError: () => failed(queryClient),
  });

  const markAllRead = useMutation({
    mutationFn: (category?: string) => notificationsApi.markAllRead(category),
    onMutate: () => {
      updateLists(queryClient, (data) => setNotificationRead(data, true));
      queryClient.setQueryData<CountResponse>(QueryKeys.NOTIFICATIONS.UNREAD_COUNT, (data) =>
        shiftUnreadCount(data, -(data?.data?.count ?? 0))
      );
    },
    onError: () => failed(queryClient),
    onSettled: () => refresh(queryClient),
  });

  const restore = useMutation({
    mutationFn: (item: NotificationItem) => notificationsApi.restore(item.id),
    onMutate: (item) => {
      updateLists(queryClient, (data) => restoreNotification(data, item));
      if (!item.read) {
        shiftCount(queryClient, 1);
      }
    },
    onError: () => failed(queryClient),
  });

  const remove = useMutation({
    mutationFn: (item: NotificationItem) => notificationsApi.remove(item.id),
    onMutate: (item) => {
      updateLists(queryClient, (data) => removeNotification(data, item.id));
      if (!item.read) {
        shiftCount(queryClient, -1);
      }
    },
    onSuccess: (_result, item) => {
      toast(NOTIFICATION_TEXT.DELETED, {
        action: { label: NOTIFICATION_TEXT.UNDO, onClick: () => restore.mutate(item) },
      });
    },
    onError: () => failed(queryClient),
  });

  const clearRead = useMutation({
    mutationFn: () => notificationsApi.deleteRead<ApiDetailResponse<{ deleted: number }>>(),
    onMutate: () => updateLists(queryClient, removeReadNotifications),
    onSuccess: (response) => toast.success(response.message),
    onError: () => failed(queryClient),
    onSettled: () => refresh(queryClient),
  });

  return { markRead, markUnread, markAllRead, remove, restore, clearRead };
}

/** Turns one category's push on or off, showing the change at once. */
export function useUpdatePushPreference() {
  const queryClient = useQueryClient();
  const key = QueryKeys.NOTIFICATIONS.PREFERENCES;
  return useMutation({
    mutationFn: ({ category, enabled }: { category: string; enabled: boolean }) =>
      notificationsApi.updatePreferences<ApiDetailResponse<PushPreferences>>({
        [category]: enabled,
      }),
    onMutate: async ({ category, enabled }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ApiDetailResponse<PushPreferences>>(key);
      if (previous) {
        queryClient.setQueryData(key, {
          ...previous,
          data: {
            ...previous.data,
            categories: previous.data.categories.map((each) =>
              each.key === category ? { ...each, enabled } : each
            ),
          },
        });
      }
      return { previous };
    },
    onSuccess: (response) => queryClient.setQueryData(key, response),
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(key, context.previous);
      }
      toast.error(getErrorMessage(error, NOTIFICATION_TEXT.UPDATE_ERROR));
    },
  });
}

export function useResetPushPreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => notificationsApi.resetPreferences<ApiDetailResponse<PushPreferences>>(),
    onSuccess: (response) => {
      queryClient.setQueryData(QueryKeys.NOTIFICATIONS.PREFERENCES, response);
      toast.success(response.message);
    },
    onError: (error) => toast.error(getErrorMessage(error, NOTIFICATION_TEXT.UPDATE_ERROR)),
  });
}
