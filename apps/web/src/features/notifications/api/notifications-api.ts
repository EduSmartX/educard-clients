/**
 * The web app's notification API and query definitions (shared with mobile).
 */
import { createNotificationQueries, createNotificationsApi } from '@educard/shared';
import apiClient from '@/lib/api';

export const notificationsApi = createNotificationsApi(apiClient);
export const notificationQueries = createNotificationQueries(notificationsApi);
