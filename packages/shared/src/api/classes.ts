/**
 * Classes API: the backend's class endpoints, used by web and mobile.
 */

import type { AxiosInstance } from "axios";
import { bodyOf, type RequestParams } from "./request";
import { createScopedResourceApi, scopedResourceUrls } from "./scoped-resource";

export const CLASS_URLS = {
  ...scopedResourceUrls("/classes"),
  eligible: "/classes/employee/eligible/",
};

export function createClassesApi(client: AxiosInstance) {
  return {
    ...createScopedResourceApi(client, CLASS_URLS),
    eligible: <T>(params?: RequestParams) =>
      bodyOf<T>(client.get(CLASS_URLS.eligible, { params })),
  };
}
