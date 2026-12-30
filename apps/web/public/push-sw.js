/*
 * EduCard web push worker. Shows the FCM messages the backend sends, unless an EduCard tab
 * is focused: that tab gets the message instead and shows it as a toast. A click focuses
 * an open tab and opens the notification there, or opens a new tab.
 * Served with no-cache (vercel.json, nginx.conf) so changes reach browsers at once.
 */

const DEFAULT_ICON = '/icons/notification-192.png';
const DEFAULT_BADGE = '/icons/badge-72.png';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

function readPayload(event) {
  try {
    return event.data ? event.data.json() : {};
  } catch {
    return {};
  }
}

function inboxLink(payload) {
  const options = payload.fcmOptions || payload.fcm_options || {};
  if (options.link) {
    return options.link;
  }
  const id = payload.data && payload.data.notification_id;
  return id ? `/notifications?open=${encodeURIComponent(id)}` : '/notifications';
}

function windows() {
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true });
}

self.addEventListener('push', (event) => {
  const payload = readPayload(event);
  const note = payload.notification || {};
  const data = payload.data || {};
  const link = inboxLink(payload);

  event.waitUntil(
    windows().then((clients) => {
      const focused = clients.find(
        (client) => client.focused && client.visibilityState === 'visible'
      );
      clients.forEach((client) => client.postMessage({ type: 'educard-push-refresh' }));
      if (focused) {
        focused.postMessage({
          type: 'educard-push',
          title: note.title || '',
          body: note.body || '',
          link,
        });
        return undefined;
      }
      return self.registration.showNotification(note.title || 'EduCard', {
        body: note.body || '',
        icon: note.icon || DEFAULT_ICON,
        badge: note.badge || DEFAULT_BADGE,
        tag: note.tag || data.notification_id || undefined,
        data: { link },
      });
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(
    (event.notification.data && event.notification.data.link) || '/notifications',
    self.location.origin
  );
  const sameOrigin = target.origin === self.location.origin;
  const path = sameOrigin ? `${target.pathname}${target.search}` : target.href;

  event.waitUntil(
    windows().then((clients) => {
      const client = clients.find((each) => new URL(each.url).origin === self.location.origin);
      if (client && sameOrigin) {
        client.postMessage({ type: 'educard-push-open', link: path });
        return client.focus();
      }
      return self.clients.openWindow(target.href);
    })
  );
});
