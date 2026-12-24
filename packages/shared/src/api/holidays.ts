/**
 * Holiday calendar and working-day policy API, used by web and mobile. Reads use the
 * endpoints open to every signed-in user; writes use the admin endpoints.
 */

import type { AxiosInstance } from "axios";
import {
  bodyOf,
  multipart,
  type RequestConfig,
  type RequestParams,
} from "./request";

const HOLIDAYS = "/attendance/holiday-calendar/";
const ADMIN_HOLIDAYS = "/attendance/admin/holiday-calendar/";
const POLICY = "/attendance/working-day-policy/";
const ADMIN_POLICY = "/attendance/admin/working-day-policy/";

export const HOLIDAY_URLS = {
  list: HOLIDAYS,
  detail: (id: string) => `${HOLIDAYS}${id}/`,
  adminList: ADMIN_HOLIDAYS,
  adminDetail: (id: string) => `${ADMIN_HOLIDAYS}${id}/`,
  template: `${ADMIN_HOLIDAYS}download-template/`,
  bulkUpload: `${ADMIN_HOLIDAYS}bulk-upload/`,
  sendNotification: `${ADMIN_HOLIDAYS}send-notification/`,
  policies: POLICY,
  adminPolicies: ADMIN_POLICY,
  adminPolicy: (id: string) => `${ADMIN_POLICY}${id}/`,
};

export function createHolidaysApi(client: AxiosInstance) {
  return {
    list: <T>(params?: RequestParams) =>
      bodyOf<T>(client.get(HOLIDAY_URLS.list, { params })),
    get: <T>(id: string) => bodyOf<T>(client.get(HOLIDAY_URLS.detail(id))),
    /** One holiday, or an array of holidays. */
    create: <T>(data: unknown) =>
      bodyOf<T>(client.post(HOLIDAY_URLS.adminList, data)),
    update: <T>(id: string, data: unknown) =>
      bodyOf<T>(client.patch(HOLIDAY_URLS.adminDetail(id), data)),
    remove: <T>(id: string) =>
      bodyOf<T>(client.delete(HOLIDAY_URLS.adminDetail(id))),
    template: () =>
      bodyOf<Blob>(client.get(HOLIDAY_URLS.template, { responseType: "blob" })),
    bulkUpload: <T>(form: FormData, config?: RequestConfig) =>
      bodyOf<T>(client.post(HOLIDAY_URLS.bulkUpload, form, multipart(config))),
    sendNotification: <T>(holidayIds: string[]) =>
      bodyOf<T>(
        client.post(HOLIDAY_URLS.sendNotification, {
          holiday_ids: holidayIds,
        }),
      ),
    policies: <T>() => bodyOf<T>(client.get(HOLIDAY_URLS.policies)),
    createPolicy: <T>(data: unknown) =>
      bodyOf<T>(client.post(HOLIDAY_URLS.adminPolicies, data)),
    updatePolicy: <T>(id: string, data: unknown) =>
      bodyOf<T>(client.patch(HOLIDAY_URLS.adminPolicy(id), data)),
    removePolicy: <T>(id: string) =>
      bodyOf<T>(client.delete(HOLIDAY_URLS.adminPolicy(id))),
  };
}
