/**
 * Helpers for the shared area API factories. Each factory call returns the raw response
 * body; each app keeps its own unwrapping and types.
 */

import type { AxiosRequestConfig } from "axios";

/** Which backend namespace a call goes to: admins use `admin`, other staff `employee`. */
export type ApiScope = "admin" | "employee";

/** Extra axios options a caller may pass (timeout, responseType, headers, params). */
export type RequestConfig = Omit<AxiosRequestConfig, "url" | "method" | "data">;

/** Query parameters: a plain object, or URLSearchParams sent as built. */
export type RequestParams = object | URLSearchParams;

export function bodyOf<T>(request: Promise<{ data: T }>): Promise<T> {
  return request.then((response) => response.data);
}

export function multipart(config?: RequestConfig): RequestConfig {
  return {
    ...config,
    headers: { ...config?.headers, "Content-Type": "multipart/form-data" },
  };
}
