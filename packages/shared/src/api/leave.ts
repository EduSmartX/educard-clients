/**
 * Leave API: leave types, allocations, balances, requests and reviews, used by web and
 * mobile. Allocation, balance and request lists live under `/leave/admin/` and
 * `/leave/employee/`; a user's own requests under `/leave/user/`; reviews under employee.
 */

import type { AxiosInstance } from "axios";
import {
  bodyOf,
  type ApiScope,
  type RequestConfig,
  type RequestParams,
} from "./request";

const scoped = (
  scope: ApiScope,
  kind: "allocations" | "balances" | "requests",
) => `/leave/${scope}/${kind}/`;
const MY_REQUESTS = "/leave/user/requests/";
const REVIEWS = "/leave/employee/reviews/";
const EMPLOYEE_BALANCES = scoped("employee", "balances");

export const LEAVE_URLS = {
  leaveTypes: "/core/leave-types/",
  roleTypes: "/core/organization-role-types/",
  allocations: (scope: ApiScope) => scoped(scope, "allocations"),
  allocation: (scope: ApiScope, id: string) =>
    `${scoped(scope, "allocations")}${id}/`,
  balances: (scope: ApiScope) => scoped(scope, "balances"),
  balance: (scope: ApiScope, id: string) =>
    `${scoped(scope, "balances")}${id}/`,
  myBalanceSummary: `${EMPLOYEE_BALANCES}my-balance/`,
  userBalances: (userId: string) => `${EMPLOYEE_BALANCES}user/${userId}/`,
  requests: (scope: ApiScope) => scoped(scope, "requests"),
  request: (scope: ApiScope, id: string) =>
    `${scoped(scope, "requests")}${id}/`,
  myRequests: MY_REQUESTS,
  myRequest: (id: string) => `${MY_REQUESTS}${id}/`,
  cancelRequest: (id: string) => `${MY_REQUESTS}${id}/cancel/`,
  calculateWorkingDays: `${MY_REQUESTS}calculate-working-days/`,
  reviews: REVIEWS,
  review: (id: string) => `${REVIEWS}${id}/`,
  approve: (id: string) => `${REVIEWS}${id}/approve/`,
  reject: (id: string) => `${REVIEWS}${id}/reject/`,
  reviewAttachment: (id: string) => `${REVIEWS}${id}/attachment/`,
  managementContext: `${REVIEWS}management-context/`,
};

export function createLeaveApi(client: AxiosInstance) {
  return {
    leaveTypes: <T>() => bodyOf<T>(client.get(LEAVE_URLS.leaveTypes)),
    roleTypes: <T>() => bodyOf<T>(client.get(LEAVE_URLS.roleTypes)),

    allocations: <T>(scope: ApiScope, params?: RequestParams) =>
      bodyOf<T>(client.get(LEAVE_URLS.allocations(scope), { params })),
    allocation: <T>(scope: ApiScope, id: string) =>
      bodyOf<T>(client.get(LEAVE_URLS.allocation(scope, id))),
    createAllocation: <T>(data: unknown, config?: RequestConfig) =>
      bodyOf<T>(client.post(LEAVE_URLS.allocations("admin"), data, config)),
    updateAllocation: <T>(id: string, data: unknown, config?: RequestConfig) =>
      bodyOf<T>(client.patch(LEAVE_URLS.allocation("admin", id), data, config)),
    removeAllocation: <T>(id: string) =>
      bodyOf<T>(client.delete(LEAVE_URLS.allocation("admin", id))),

    balances: <T>(scope: ApiScope, params?: RequestParams) =>
      bodyOf<T>(client.get(LEAVE_URLS.balances(scope), { params })),
    balance: <T>(scope: ApiScope, id: string) =>
      bodyOf<T>(client.get(LEAVE_URLS.balance(scope, id))),
    myBalanceSummary: <T>() =>
      bodyOf<T>(client.get(LEAVE_URLS.myBalanceSummary)),
    userBalances: <T>(userId: string, params?: RequestParams) =>
      bodyOf<T>(client.get(LEAVE_URLS.userBalances(userId), { params })),
    createBalance: <T>(scope: ApiScope, data: unknown) =>
      bodyOf<T>(client.post(LEAVE_URLS.balances(scope), data)),
    updateBalance: <T>(scope: ApiScope, id: string, data: unknown) =>
      bodyOf<T>(client.patch(LEAVE_URLS.balance(scope, id), data)),
    removeBalance: <T>(scope: ApiScope, id: string) =>
      bodyOf<T>(client.delete(LEAVE_URLS.balance(scope, id))),

    requests: <T>(scope: ApiScope, params?: RequestParams) =>
      bodyOf<T>(client.get(LEAVE_URLS.requests(scope), { params })),
    request: <T>(scope: ApiScope, id: string) =>
      bodyOf<T>(client.get(LEAVE_URLS.request(scope, id))),

    myRequests: <T>(params?: RequestParams) =>
      bodyOf<T>(client.get(LEAVE_URLS.myRequests, { params })),
    myRequest: <T>(id: string, params?: RequestParams) =>
      bodyOf<T>(client.get(LEAVE_URLS.myRequest(id), { params })),
    /** JSON, or FormData with the multipart header in `config` when a file is attached. */
    createRequest: <T>(data: unknown, config?: RequestConfig) =>
      bodyOf<T>(client.post(LEAVE_URLS.myRequests, data, config)),
    updateRequest: <T>(id: string, data: unknown, config?: RequestConfig) =>
      bodyOf<T>(client.patch(LEAVE_URLS.myRequest(id), data, config)),
    cancelRequest: <T>(id: string, data?: unknown) =>
      bodyOf<T>(client.post(LEAVE_URLS.cancelRequest(id), data)),
    calculateWorkingDays: <T>(data: unknown) =>
      bodyOf<T>(client.post(LEAVE_URLS.calculateWorkingDays, data)),

    reviews: <T>(params?: RequestParams) =>
      bodyOf<T>(client.get(LEAVE_URLS.reviews, { params })),
    review: <T>(id: string) => bodyOf<T>(client.get(LEAVE_URLS.review(id))),
    approve: <T>(id: string, data: unknown) =>
      bodyOf<T>(client.post(LEAVE_URLS.approve(id), data)),
    reject: <T>(id: string, data: unknown) =>
      bodyOf<T>(client.post(LEAVE_URLS.reject(id), data)),
    reviewAttachment: <T>(id: string) =>
      bodyOf<T>(client.get(LEAVE_URLS.reviewAttachment(id))),
    managementContext: <T>() =>
      bodyOf<T>(client.get(LEAVE_URLS.managementContext)),
  };
}
