/**
 * The native PushHelper module (ios/EduCard/PushHelper.swift, android/.../PushHelperModule.kt):
 * the iOS app-icon badge, removing delivered notifications once they're read in the app, and
 * the native app version. Every call is a safe no-op when the module isn't there (tests, an
 * older build).
 */

import { NativeModules, Platform } from 'react-native';

type PushHelperModule = {
  appVersion?: string;
  getConstants?: () => { appVersion?: string };
  setBadgeCount: (count: number) => void;
  clearDelivered: (ids: string[]) => void;
  clearAllDelivered: () => void;
};

const native = NativeModules.PushHelper as PushHelperModule | undefined;

function call(run: (module: PushHelperModule) => void): void {
  if (!native) {
    return;
  }
  try {
    run(native);
  } catch {
    // Notification housekeeping never breaks the action that asked for it.
  }
}

/** "1.0 (2)": version name and build number, or '' when unknown. */
export function nativeAppVersion(): string {
  try {
    return native?.appVersion ?? native?.getConstants?.().appVersion ?? '';
  } catch {
    return '';
  }
}

/** The iOS app-icon badge; Android launchers show their own dot. */
export function setAppBadge(count: number): void {
  if (Platform.OS === 'ios') {
    call(module => module.setBadgeCount(Math.max(0, Math.floor(count))));
  }
}

/** Removes the delivered notifications of these inbox items from the notification centre. */
export function clearDeliveredNotifications(ids: string[]): void {
  const wanted = ids.filter(Boolean);
  if (wanted.length > 0) {
    call(module => module.clearDelivered(wanted));
  }
}

export function clearAllDeliveredNotifications(): void {
  call(module => module.clearAllDelivered());
}
