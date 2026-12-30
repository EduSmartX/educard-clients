import {
  parseNotificationExtra,
  QueryKeys,
  type NotificationItem,
  type PushData,
} from '@educard/shared';
import {
  getInitialNotification,
  getMessaging,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
  type FirebaseMessagingTypes,
} from '@react-native-firebase/messaging';
import { useNavigation } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect } from 'react';

import { useAuthStore } from '@/lib/auth-store';
import { useToast } from '@/lib/toast-context';
import type { SharedStackNavigation } from '@/navigation/types';

import { notificationsApi } from '../api';
import {
  goToNotificationRoute,
  resolveNotificationRoute,
} from '../notification-targets';
import { pushAvailable, registerPushDevice } from './push-service';

/** The push that launched the app is opened once, not again on later re-renders. */
let initialPushHandled = false;

/** A tapped push as an inbox entry, enough to find its screen. */
function itemFromPush(
  data: PushData,
): Pick<NotificationItem, 'id' | 'target' | 'target_id' | 'data'> {
  return {
    id: data.notification_id ?? '',
    target: data.target ?? '',
    target_id: data.target_id ?? '',
    data: parseNotificationExtra(data.extra),
  };
}

/**
 * For the signed-in app: registers this device once per session (and on token refresh)
 * when notifications are allowed, refreshes the inbox and shows a toast for a push that
 * arrives while the app is open, and opens a tapped push on its screen (or the inbox).
 */
export function usePushSession() {
  const navigation = useNavigation<SharedStackNavigation>();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const userId = useAuthStore(state => state.user?.public_id);
  const role = useAuthStore(state => state.user?.role);

  const openPush = useCallback(
    (data: PushData | undefined) => {
      if (!data) {
        return;
      }
      const item = itemFromPush(data);
      if (item.id) {
        void notificationsApi.markRead(item.id).catch(() => undefined);
      }
      void queryClient.invalidateQueries({
        queryKey: QueryKeys.NOTIFICATIONS.ALL,
      });
      const destination = resolveNotificationRoute(item, role);
      if (destination) {
        goToNotificationRoute(navigation, destination);
      } else {
        navigation.navigate('Notifications', { openId: item.id || undefined });
      }
    },
    [navigation, queryClient, role],
  );

  useEffect(() => {
    if (userId) {
      void registerPushDevice();
    }
  }, [userId]);

  useEffect(() => {
    if (!pushAvailable()) {
      return undefined;
    }
    const instance = getMessaging();
    const toData = (message: FirebaseMessagingTypes.RemoteMessage) =>
      message.data as PushData | undefined;

    if (!initialPushHandled) {
      initialPushHandled = true;
      void getInitialNotification(instance).then(message => {
        if (message) {
          openPush(toData(message));
        }
      });
    }

    const unsubscribers = [
      onTokenRefresh(instance, token => void registerPushDevice(token)),
      onNotificationOpenedApp(instance, message => openPush(toData(message))),
      onMessage(instance, message => {
        void queryClient.invalidateQueries({
          queryKey: QueryKeys.NOTIFICATIONS.ALL,
        });
        const title = message.notification?.title;
        if (!title) {
          return;
        }
        showToast({
          type: 'info',
          title,
          message: message.notification?.body,
          action: {
            label: 'View',
            onPress: () => openPush(toData(message)),
          },
        });
      }),
    ];
    return () => unsubscribers.forEach(unsubscribe => unsubscribe());
  }, [openPush, queryClient, showToast]);
}

/** Mounted in the shared stack's first screen (Tabs), so taps can open any stack screen. */
export function PushSession() {
  usePushSession();
  return null;
}
