/**
 * Subjects API: the backend's subject endpoints, used by web and mobile.
 */

import type { AxiosInstance } from "axios";
import {
  bodyOf,
  multipart,
  type RequestConfig,
  type RequestParams,
} from "./request";

const BASE = "/subjects/";

export const SUBJECT_URLS = {
  list: BASE,
  detail: (id: string) => `${BASE}${id}/`,
  activate: (id: string) => `${BASE}${id}/activate/`,
  bulkUpload: `${BASE}bulk-upload/`,
  template: `${BASE}download-template/`,
};

export function createSubjectsApi(client: AxiosInstance) {
  return {
    list: <T>(params?: RequestParams) =>
      bodyOf<T>(client.get(SUBJECT_URLS.list, { params })),
    get: <T>(id: string, params?: RequestParams) =>
      bodyOf<T>(client.get(SUBJECT_URLS.detail(id), { params })),
    create: <T>(data: unknown, params?: RequestParams) =>
      bodyOf<T>(client.post(SUBJECT_URLS.list, data, { params })),
    update: <T>(id: string, data: unknown) =>
      bodyOf<T>(client.patch(SUBJECT_URLS.detail(id), data)),
    remove: <T>(id: string) =>
      bodyOf<T>(client.delete(SUBJECT_URLS.detail(id))),
    activate: <T>(id: string) =>
      bodyOf<T>(client.post(SUBJECT_URLS.activate(id))),
    bulkUpload: <T>(form: FormData, config?: RequestConfig) =>
      bodyOf<T>(client.post(SUBJECT_URLS.bulkUpload, form, multipart(config))),
    template: () =>
      bodyOf<Blob>(client.get(SUBJECT_URLS.template, { responseType: "blob" })),
  };
}
