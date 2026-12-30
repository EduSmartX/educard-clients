/**
 * Browser push: asks permission, gets this browser's FCM token through our own service
 * worker (`/push-sw.js`) and registers it for the signed-in session. The Firebase SDK
 * loads only when push is used, and only for the token; the worker shows the messages.
 */
import type { Messaging } from 'firebase/messaging';
import { APP_VERSION } from '@/constants/app-config';
import { notificationsApi } from '../api/notifications-api';

export const PUSH_WORKER_URL = '/push-sw.js';

const FIREBASE_CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};
const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY as string | undefined;
const UNREGISTER_TIMEOUT_MS = 2500;
/** Set when someone turns push off for this browser on the settings page. */
const OFF_KEY = 'educard.webPushOff';

export type WebPushState = 'unsupported' | 'unconfigured' | 'blocked' | 'prompt' | 'off' | 'on';

function turnedOff(): boolean {
  try {
    return localStorage.getItem(OFF_KEY) === '1';
  } catch {
    return false;
  }
}

function setTurnedOff(off: boolean) {
  try {
    if (off) {
      localStorage.setItem(OFF_KEY, '1');
    } else {
      localStorage.removeItem(OFF_KEY);
    }
  } catch {
    // Private mode: push simply stays as the permission says.
  }
}

function isConfigured(): boolean {
  return (
    !!VAPID_KEY &&
    !!FIREBASE_CONFIG.apiKey &&
    !!FIREBASE_CONFIG.projectId &&
    !!FIREBASE_CONFIG.messagingSenderId &&
    !!FIREBASE_CONFIG.appId
  );
}

function isSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.isSecureContext &&
    'Notification' in window &&
    'serviceWorker' in navigator &&
    'PushManager' in window
  );
}

/** Where this browser stands: no support, not set up, blocked, not asked, turned off, or on. */
export function webPushState(): WebPushState {
  if (!isSupported()) {
    return 'unsupported';
  }
  if (!isConfigured()) {
    return 'unconfigured';
  }
  if (Notification.permission === 'denied') {
    return 'blocked';
  }
  if (Notification.permission !== 'granted') {
    return 'prompt';
  }
  return turnedOff() ? 'off' : 'on';
}

let messagingPromise: Promise<Messaging | null> | null = null;

function loadMessaging(): Promise<Messaging | null> {
  messagingPromise ??= (async () => {
    const [{ getApps, initializeApp }, messaging] = await Promise.all([
      import('firebase/app'),
      import('firebase/messaging'),
    ]);
    if (!(await messaging.isSupported())) {
      return null;
    }
    const app = getApps()[0] ?? initializeApp(FIREBASE_CONFIG);
    return messaging.getMessaging(app);
  })().catch(() => null);
  return messagingPromise;
}

async function currentToken(): Promise<string | null> {
  const messaging = await loadMessaging();
  if (!messaging) {
    return null;
  }
  const registration = await navigator.serviceWorker.register(PUSH_WORKER_URL, { scope: '/' });
  const { getToken } = await import('firebase/messaging');
  return getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
}

/** "Chrome on macOS" style label for the device list. */
function deviceLabel(): string {
  const agent = navigator.userAgent;
  const browser =
    [
      ['Edg/', 'Edge'],
      ['OPR/', 'Opera'],
      ['Firefox/', 'Firefox'],
      ['Chrome/', 'Chrome'],
      ['Safari/', 'Safari'],
    ].find(([marker]) => agent.includes(marker))?.[1] ?? 'Browser';
  const system =
    [
      ['Windows', 'Windows'],
      ['Mac OS X', 'macOS'],
      ['Android', 'Android'],
      ['Linux', 'Linux'],
    ].find(([marker]) => agent.includes(marker))?.[1] ?? '';
  return system ? `${browser} on ${system}` : browser;
}

/**
 * Registers this browser for the current session when permission is already given.
 * Called after sign-in and on each load: a new session needs the device again.
 */
export async function syncWebPush(): Promise<boolean> {
  if (webPushState() !== 'on') {
    return false;
  }
  try {
    const token = await currentToken();
    if (!token) {
      return false;
    }
    await notificationsApi.registerDevice({
      token,
      platform: 'web',
      app_version: APP_VERSION,
      device_label: deviceLabel(),
    });
    return true;
  } catch {
    return false;
  }
}

/** "Turn on desktop notifications": must run from a click, as browsers require. */
export async function enableWebPush(): Promise<WebPushState> {
  if (!isSupported() || !isConfigured()) {
    return webPushState();
  }
  setTurnedOff(false);
  const permission = await Notification.requestPermission();
  if (permission === 'granted') {
    await syncWebPush();
  }
  return webPushState();
}

/**
 * Stops push to this browser: unregisters the token and deletes it, so the next person
 * who signs in here starts clean. Never holds up sign-out for long. `keepOff` (the
 * settings switch) also keeps it off on later sign-ins until turned on again.
 */
export async function disableWebPush({ keepOff = false } = {}): Promise<void> {
  const wasOn = webPushState() === 'on';
  if (keepOff) {
    setTurnedOff(true);
  }
  if (!wasOn) {
    return;
  }
  const work = (async () => {
    const messaging = await loadMessaging();
    if (!messaging) {
      return;
    }
    const registration = await navigator.serviceWorker.getRegistration(PUSH_WORKER_URL);
    if (!registration) {
      return;
    }
    const { deleteToken, getToken } = await import('firebase/messaging');
    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: registration,
    });
    if (token) {
      await notificationsApi.unregisterDevice(token).catch(() => undefined);
      await deleteToken(messaging);
    }
  })().catch(() => undefined);
  await Promise.race([work, new Promise((resolve) => setTimeout(resolve, UNREGISTER_TIMEOUT_MS))]);
}
