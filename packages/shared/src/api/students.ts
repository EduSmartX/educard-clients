/**
 * Students API: the backend's student endpoints, used by web and mobile. The organization
 * list and detail are read-only for most staff; changes go through the class endpoints.
 */

import type { AxiosInstance, AxiosResponse } from "axios";
import {
  bodyOf,
  multipart,
  type RequestConfig,
  type RequestParams,
} from "./request";

const BASE = "/students/";
const BULK = "/students/bulk-operations/";
const classBase = (classId: string) => `/students/classes/${classId}/students/`;

export const STUDENT_URLS = {
  list: BASE,
  detail: (id: string) => `${BASE}${id}/`,
  activate: (id: string) => `${BASE}${id}/activate/`,
  classList: classBase,
  classDetail: (classId: string, id: string) => `${classBase(classId)}${id}/`,
  classActivate: (classId: string, id: string) =>
    `${classBase(classId)}${id}/activate/`,
  resetPasswords: (classId: string) => `${classBase(classId)}reset-passwords/`,
  credentials: (classId: string) => `${classBase(classId)}credentials/`,
  passwordStatus: (classId: string) => `${classBase(classId)}password-status/`,
  temporaryPassword: (classId: string, id: string) =>
    `${classBase(classId)}${id}/temporary-password/`,
  setTemporaryPassword: (classId: string, id: string) =>
    `${classBase(classId)}${id}/set-temporary-password/`,
  idCardValues: (classId: string, id: string) =>
    `${classBase(classId)}${id}/id-card-values/`,
  idCardValueRevoke: (classId: string, id: string, key: string) =>
    `${classBase(classId)}${id}/id-card-values/${key}/revoke/`,
  template: `${BULK}download_template/`,
  bulkUpload: `${BULK}bulk_upload/`,
  export: `${BULK}export_students_data/`,
};

export function createStudentsApi(client: AxiosInstance) {
  return {
    list: <T>(params?: RequestParams) =>
      bodyOf<T>(client.get(STUDENT_URLS.list, { params })),
    get: <T>(id: string, params?: RequestParams) =>
      bodyOf<T>(client.get(STUDENT_URLS.detail(id), { params })),
    update: <T>(id: string, data: unknown) =>
      bodyOf<T>(client.patch(STUDENT_URLS.detail(id), data)),
    remove: <T>(id: string) =>
      bodyOf<T>(client.delete(STUDENT_URLS.detail(id))),
    activate: <T>(id: string) =>
      bodyOf<T>(client.post(STUDENT_URLS.activate(id))),

    classList: <T>(classId: string, params?: RequestParams) =>
      bodyOf<T>(client.get(STUDENT_URLS.classList(classId), { params })),
    classCreate: <T>(classId: string, data: unknown, params?: RequestParams) =>
      bodyOf<T>(client.post(STUDENT_URLS.classList(classId), data, { params })),
    classUpdate: <T>(classId: string, id: string, data: unknown) =>
      bodyOf<T>(client.patch(STUDENT_URLS.classDetail(classId, id), data)),
    classRemove: <T>(classId: string, id: string) =>
      bodyOf<T>(client.delete(STUDENT_URLS.classDetail(classId, id))),
    classActivate: <T>(classId: string, id: string) =>
      bodyOf<T>(client.post(STUDENT_URLS.classActivate(classId, id))),

    /** New passwords for the class; the whole response, for the file name header. */
    resetPasswordsFile: (
      classId: string,
      config?: RequestConfig,
    ): Promise<AxiosResponse<Blob>> =>
      client.post(STUDENT_URLS.resetPasswords(classId), undefined, {
        ...config,
        responseType: "blob",
      }),
    /** The class's current temporary passwords; the whole response, as above. */
    credentialsFile: (
      classId: string,
      config?: RequestConfig,
    ): Promise<AxiosResponse<Blob>> =>
      client.get(STUDENT_URLS.credentials(classId), {
        ...config,
        responseType: "blob",
      }),
    passwordStatus: <T>(classId: string) =>
      bodyOf<T>(client.get(STUDENT_URLS.passwordStatus(classId))),
    temporaryPassword: <T>(classId: string, id: string) =>
      bodyOf<T>(client.get(STUDENT_URLS.temporaryPassword(classId, id))),
    setTemporaryPassword: <T>(classId: string, id: string) =>
      bodyOf<T>(client.post(STUDENT_URLS.setTemporaryPassword(classId, id))),

    template: (params?: RequestParams) =>
      bodyOf<Blob>(
        client.get(STUDENT_URLS.template, { params, responseType: "blob" }),
      ),
    bulkUpload: <T>(form: FormData, config?: RequestConfig) =>
      bodyOf<T>(client.post(STUDENT_URLS.bulkUpload, form, multipart(config))),
    export: (payload: unknown, config?: RequestConfig) =>
      bodyOf<Blob>(
        client.post(STUDENT_URLS.export, payload, {
          ...config,
          responseType: "blob",
        }),
      ),
  };
}
