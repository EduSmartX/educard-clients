/**
 * Phone push with @react-native-firebase/messaging: permission, this device's FCM token
 * registered for the signed-in session, and clean-up on sign-out. Everything is a no-op
 * when the build has no Firebase config file (push is then simply off).
 */

import { getApps } from '@react-native-firebase/app';
import {
  deleteToken,
  getMessaging,
  getToken,
  type FirebaseMessagingTypes,
} from '@react-native-firebase/messaging';
import { Platform } from 'react-native';
import {
  checkNotifications,
  requestNotifications,
  RESULTS,
} from 'react-native-permissions';

import * as SecureStore from '@/lib/secure-store';

import { notificationsApi } from '../api';
import {
  clearAllDeliveredNotifications,
  nativeAppVersion,
  setAppBadge,
} from './push-helper';

export type PushPermission = 'unavailable' | 'granted' | 'prompt' | 'blocked';

const UNREGISTER_TIMEOUT_MS = 2500;
const SNOOZE_KEY = 'educard.pushPromptSnoozedAt';
const DAY_MS = 24 * 60 * 60 * 1000;

export function pushAvailable(): boolean {
  try {
    return getApps().length > 0;
  } catch {
    return false;
  }
}

function messaging(): FirebaseMessagingTypes.Module | null {
  return pushAvailable() ? getMessaging() : null;
}

export async function pushPermission(): Promise<PushPermission> {
  if (!pushAvailable()) {
    return 'unavailable';
  }
  const { status } = await checkNotifications();
  if (status === RESULTS.GRANTED || status === RESULTS.LIMITED) {
    return 'granted';
  }
  return status === RESULTS.BLOCKED || status === RESULTS.UNAVAILABLE
    ? 'blocked'
    : 'prompt';
}

/** Registers this device for the current session when notifications are allowed. */
export async function registerPushDevice(token?: string): Promise<boolean> {
  const instance = messaging();
  if (!instance || (await pushPermission()) !== 'granted') {
    return false;
  }
  try {
    const value = token ?? (await getToken(instance));
    if (!value) {
      return false;
    }
    const appVersion = nativeAppVersion();
    await notificationsApi.registerDevice({
      token: value,
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
      device_label: `${Platform.OS === 'ios' ? 'iOS' : 'Android'} ${String(
        Platform.Version,
      )}`,
      ...(appVersion ? { app_version: appVersion } : {}),
    });
    return true;
  } catch {
    return false;
  }
}

/** The system prompt (from a tap on "Turn on"), then registration when allowed. */
export async function enablePush(): Promise<PushPermission> {
  if (!pushAvailable()) {
    return 'unavailable';
  }
  await requestNotifications(['alert', 'badge', 'sound']);
  const permission = await pushPermission();
  if (permission === 'granted') {
    await registerPushDevice();
  }
  return permission;
}

/**
 * Sign-out: unregisters and deletes this device's token while the session can still
 * call the API. Never holds up sign-out for long.
 */
export async function stopPush(): Promise<void> {
  // The next person to sign in on this phone shouldn't see this user's banners or badge.
  clearAllDeliveredNotifications();
  setAppBadge(0);
  const instance = messaging();
  if (!instance) {
    return;
  }
  const work = (async () => {
    const token = await getToken(instance).catch(() => null);
    if (token) {
      await notificationsApi.unregisterDevice(token).catch(() => undefined);
    }
    await deleteToken(instance).catch(() => undefined);
  })();
  await Promise.race([
    work,
    new Promise(resolve => setTimeout(resolve, UNREGISTER_TIMEOUT_MS)),
  ]);
}

/** "Not now" on the turn-on card hides it for a while. */
export async function snoozePushPrompt(): Promise<void> {
  await SecureStore.setItemAsync(SNOOZE_KEY, String(Date.now()));
}

export async function isPushPromptSnoozed(days: number): Promise<boolean> {
  const value = await SecureStore.getItemAsync(SNOOZE_KEY).catch(() => null);
  const since = Number(value);
  return (
    Number.isFinite(since) && since > 0 && Date.now() - since < days * DAY_MS
  );
}
