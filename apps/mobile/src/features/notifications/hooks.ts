/**
 * Inbox hooks: the unread count, the paged list, push preferences, and the read / unread /
 * delete actions. Actions change every cached list and the count at once, then refetch,
 * so the bell and the inbox agree without waiting for the server.
 */

import {
  getErrorMessage,
  NOTIFICATION_CONFIG,
  NOTIFICATION_TEXT,
  QueryKeys,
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
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';

import { useAuthStore } from '@/lib/auth-store';
import { useToast } from '@/lib/toast-context';

import { notificationQueries, notificationsApi } from './api';
import {
  clearAllDeliveredNotifications,
  clearDeliveredNotifications,
} from './push/push-helper';

type CountResponse = ApiDetailResponse<{ count: number }>;

const LISTS_KEY = ['notifications', 'list'] as const;

export function useUnreadCount() {
  const signedIn = useAuthStore(state => state.isAuthenticated);
  return useQuery(notificationQueries.unreadCount({ enabled: signedIn }));
}

export function useNotificationList(filters: NotificationListFilters = {}) {
  return useInfiniteQuery(notificationQueries.list(filters));
}

export function usePushPreferences() {
  return useQuery(notificationQueries.preferences());
}

function updateLists(
  queryClient: QueryClient,
  change: (
    data: NotificationPages | undefined,
  ) => NotificationPages | undefined,
) {
  queryClient.setQueriesData<NotificationPages>(
    { queryKey: LISTS_KEY },
    change,
  );
}

function shiftCount(queryClient: QueryClient, delta: number) {
  queryClient.setQueryData<CountResponse>(
    QueryKeys.NOTIFICATIONS.UNREAD_COUNT,
    data => shiftUnreadCount(data, delta),
  );
}

function refresh(queryClient: QueryClient) {
  void queryClient.invalidateQueries({
    queryKey: QueryKeys.NOTIFICATIONS.ALL,
  });
}

/** Read, unread, delete (with Undo), mark all read and clear read. */
export function useNotificationActions() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const failed = () => {
    showToast({ type: 'error', title: NOTIFICATION_TEXT.UPDATE_ERROR });
    refresh(queryClient);
  };

  const markRead = useMutation({
    mutationFn: (item: NotificationItem) => notificationsApi.markRead(item.id),
    onMutate: item => {
      clearDeliveredNotifications([item.id]);
      if (!item.read) {
        updateLists(queryClient, data =>
          setNotificationRead(data, true, item.id),
        );
        shiftCount(queryClient, -1);
      }
    },
    onError: failed,
  });

  const markUnread = useMutation({
    mutationFn: (item: NotificationItem) =>
      notificationsApi.markUnread(item.id),
    onMutate: item => {
      if (item.read) {
        updateLists(queryClient, data =>
          setNotificationRead(data, false, item.id),
        );
        shiftCount(queryClient, 1);
      }
    },
    onError: failed,
  });

  const markAllRead = useMutation({
    mutationFn: (category?: string) => notificationsApi.markAllRead(category),
    onMutate: category => {
      if (!category) {
        clearAllDeliveredNotifications();
      }
      updateLists(queryClient, data => setNotificationRead(data, true));
      queryClient.setQueryData<CountResponse>(
        QueryKeys.NOTIFICATIONS.UNREAD_COUNT,
        data => shiftUnreadCount(data, -(data?.data?.count ?? 0)),
      );
    },
    onError: failed,
    onSettled: () => refresh(queryClient),
  });

  const restore = useMutation({
    mutationFn: (item: NotificationItem) => notificationsApi.restore(item.id),
    onMutate: item => {
      updateLists(queryClient, data => restoreNotification(data, item));
      if (!item.read) {
        shiftCount(queryClient, 1);
      }
    },
    onError: failed,
  });

  const remove = useMutation({
    mutationFn: (item: NotificationItem) => notificationsApi.remove(item.id),
    onMutate: item => {
      clearDeliveredNotifications([item.id]);
      updateLists(queryClient, data => removeNotification(data, item.id));
      if (!item.read) {
        shiftCount(queryClient, -1);
      }
    },
    onSuccess: (_result, item) => {
      showToast({
        type: 'info',
        title: NOTIFICATION_TEXT.DELETED,
        duration: NOTIFICATION_CONFIG.UNDO_MS,
        action: {
          label: NOTIFICATION_TEXT.UNDO,
          onPress: () => restore.mutate(item),
        },
      });
    },
    onError: failed,
  });

  const clearRead = useMutation({
    mutationFn: () =>
      notificationsApi.deleteRead<ApiDetailResponse<{ deleted: number }>>(),
    onMutate: () => updateLists(queryClient, removeReadNotifications),
    onSuccess: response =>
      showToast({ type: 'success', title: response.message }),
    onError: failed,
    onSettled: () => refresh(queryClient),
  });

  return { markRead, markUnread, markAllRead, remove, restore, clearRead };
}

/** Turns one category's push on or off, showing the change at once. */
export function useUpdatePushPreference() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const key = QueryKeys.NOTIFICATIONS.PREFERENCES;
  return useMutation({
    mutationFn: ({
      category,
      enabled,
    }: {
      category: string;
      enabled: boolean;
    }) =>
      notificationsApi.updatePreferences<ApiDetailResponse<PushPreferences>>({
        [category]: enabled,
      }),
    onMutate: async ({ category, enabled }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous =
        queryClient.getQueryData<ApiDetailResponse<PushPreferences>>(key);
      if (previous) {
        queryClient.setQueryData(key, {
          ...previous,
          data: {
            ...previous.data,
            categories: previous.data.categories.map(each =>
              each.key === category ? { ...each, enabled } : each,
            ),
          },
        });
      }
      return { previous };
    },
    onSuccess: response => queryClient.setQueryData(key, response),
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(key, context.previous);
      }
      showToast({
        type: 'error',
        title: getErrorMessage(error, NOTIFICATION_TEXT.UPDATE_ERROR),
      });
    },
  });
}

export function useResetPushPreferences() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  return useMutation({
    mutationFn: () =>
      notificationsApi.resetPreferences<ApiDetailResponse<PushPreferences>>(),
    onSuccess: response => {
      queryClient.setQueryData(QueryKeys.NOTIFICATIONS.PREFERENCES, response);
      showToast({ type: 'success', title: response.message });
    },
    onError: error =>
      showToast({
        type: 'error',
        title: getErrorMessage(error, NOTIFICATION_TEXT.UPDATE_ERROR),
      }),
  });
}
