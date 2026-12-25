/**
 * Teachers API: the backend's teacher endpoints, used by web and mobile.
 */

import type { AxiosInstance } from "axios";
import { bodyOf, type RequestParams } from "./request";
import { createScopedResourceApi, scopedResourceUrls } from "./scoped-resource";

export const TEACHER_URLS = {
  ...scopedResourceUrls("/teacher"),
  resendVerification: (id: string) =>
    `/teacher/admin/${id}/resend-verification/`,
  verifyEmail: "/teacher/verify-email/",
};

export function createTeachersApi(client: AxiosInstance) {
  return {
    ...createScopedResourceApi(client, TEACHER_URLS),
    resendVerification: <T>(id: string) =>
      bodyOf<T>(client.post(TEACHER_URLS.resendVerification(id))),
    /** Checks an email verification link's token. */
    checkVerification: <T>(params: RequestParams) =>
      bodyOf<T>(client.get(TEACHER_URLS.verifyEmail, { params })),
    /** Verifies the email and sets the password (body already encrypted by the caller). */
    verifyEmail: <T>(data: unknown) =>
      bodyOf<T>(client.post(TEACHER_URLS.verifyEmail, data)),
  };
}
