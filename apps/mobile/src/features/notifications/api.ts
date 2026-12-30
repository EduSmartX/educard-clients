/**
 * The app's notification API and query definitions (shared with the web app).
 */

import {
  createNotificationQueries,
  createNotificationsApi,
} from '@educard/shared';

import { apiClient } from '@/api/client';

export const notificationsApi = createNotificationsApi(apiClient);
export const notificationQueries = createNotificationQueries(notificationsApi);
