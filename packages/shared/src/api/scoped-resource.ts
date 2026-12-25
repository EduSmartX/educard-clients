/**
 * Calls common to resources served under `<root>/admin/` and `<root>/employee/` (classes,
 * teachers). Reads go to the caller's scope; writes always go to admin.
 */

import type { AxiosInstance } from "axios";
import {
  bodyOf,
  multipart,
  type ApiScope,
  type RequestConfig,
  type RequestParams,
} from "./request";

export function scopedResourceUrls(root: string) {
  const base = (scope: ApiScope) => `${root}/${scope}/`;
  return {
    list: base,
    detail: (scope: ApiScope, id: string) => `${base(scope)}${id}/`,
    activate: (id: string) => `${base("admin")}${id}/activate/`,
    bulkUpload: `${base("admin")}bulk-upload/`,
    template: `${base("admin")}download-template/`,
  };
}

export type ScopedResourceUrls = ReturnType<typeof scopedResourceUrls>;

export function createScopedResourceApi(
  client: AxiosInstance,
  urls: ScopedResourceUrls,
) {
  return {
    list: <T>(scope: ApiScope, params?: RequestParams) =>
      bodyOf<T>(client.get(urls.list(scope), { params })),
    get: <T>(scope: ApiScope, id: string, params?: RequestParams) =>
      bodyOf<T>(client.get(urls.detail(scope, id), { params })),
    create: <T>(data: unknown, params?: RequestParams) =>
      bodyOf<T>(client.post(urls.list("admin"), data, { params })),
    /** PUT: the whole record. */
    replace: <T>(id: string, data: unknown) =>
      bodyOf<T>(client.put(urls.detail("admin", id), data)),
    /** PATCH: only the fields sent. */
    update: <T>(id: string, data: unknown) =>
      bodyOf<T>(client.patch(urls.detail("admin", id), data)),
    remove: <T>(id: string) =>
      bodyOf<T>(client.delete(urls.detail("admin", id))),
    activate: <T>(id: string) => bodyOf<T>(client.post(urls.activate(id))),
    bulkUpload: <T>(form: FormData, config?: RequestConfig) =>
      bodyOf<T>(client.post(urls.bulkUpload, form, multipart(config))),
    template: (params?: RequestParams) =>
      bodyOf<Blob>(client.get(urls.template, { params, responseType: "blob" })),
  };
}
