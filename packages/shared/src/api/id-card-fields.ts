/**
 * Shared API - the extra details a school's ID cards print: the school's own values
 * (same on every card), each student's values (Student Edit page) and the public
 * verification QR. Used by web and mobile, each with its own axios client.
 */

import type { AxiosInstance } from "axios";
import { API_ENDPOINTS } from "../constants/api-endpoints";
import type { ApiDetailResponse } from "../types/common";
import type {
  IdCardFieldLevel,
  IdCardFieldValue,
  IdCardValueEntry,
  IdCardVerification,
} from "../types/store";
import { STUDENT_URLS } from "./students";

const STORE = API_ENDPOINTS.STORE;
const MULTIPART = { headers: { "Content-Type": "multipart/form-data" } };

/** text.<key>, file.<key>, signature.<key> (JSON) and clear.<key>, as the students API
 * reads them. */
export function idCardValuesForm(
  entries: Record<string, IdCardValueEntry>,
): FormData {
  const form = new FormData();
  for (const [key, entry] of Object.entries(entries)) {
    if (entry.text !== undefined) {
      form.append(`text.${key}`, entry.text);
    }
    if (entry.file) {
      form.append(`file.${key}`, entry.file as Blob);
    } else if (entry.signature) {
      form.append(`signature.${key}`, JSON.stringify(entry.signature));
    } else if (entry.clearFile) {
      form.append(`clear.${key}`, "true");
    }
  }
  return form;
}

function schoolValueForm(entry: IdCardValueEntry): FormData {
  const form = new FormData();
  if (entry.text !== undefined) {
    form.append("text", entry.text);
  }
  if (entry.file) {
    form.append("file", entry.file as Blob);
  } else if (entry.signature) {
    form.append("signature", JSON.stringify(entry.signature));
  } else if (entry.clearFile) {
    form.append("clear_file", "true");
  }
  return form;
}

export function createIdCardFieldApi(client: AxiosInstance) {
  return {
    /**
     * The school's fields that a design prints, with the school's own values: that ID card
     * product's designs with `product`, else any design approved for the school.
     */
    fetchSchoolFields: async (level?: IdCardFieldLevel, product?: string) =>
      (
        await client.get<ApiDetailResponse<IdCardFieldValue[]>>(
          STORE.ID_CARD_FIELDS,
          {
            params: {
              ...(level ? { level } : {}),
              ...(product ? { product } : {}),
            },
          },
        )
      ).data,
    saveSchoolValue: async (publicId: string, entry: IdCardValueEntry) =>
      (
        await client.put<ApiDetailResponse<IdCardFieldValue>>(
          STORE.ID_CARD_FIELD_VALUE(publicId),
          schoolValueForm(entry),
          MULTIPART,
        )
      ).data,

    /** One student's fields and values (empty when the school has none). */
    fetchStudentValues: async (classId: string, studentId: string) =>
      (
        await client.get<ApiDetailResponse<IdCardFieldValue[]>>(
          STUDENT_URLS.idCardValues(classId, studentId),
        )
      ).data,
    saveStudentValues: async (
      classId: string,
      studentId: string,
      entries: Record<string, IdCardValueEntry>,
    ) =>
      (
        await client.put<ApiDetailResponse<IdCardFieldValue[]>>(
          STUDENT_URLS.idCardValues(classId, studentId),
          idCardValuesForm(entries),
          MULTIPART,
        )
      ).data,
    /** A new verification code for a lost card; the old card shows "Not valid". */
    revokeStudentValue: async (
      classId: string,
      studentId: string,
      key: string,
    ) =>
      (
        await client.post<ApiDetailResponse<IdCardFieldValue[]>>(
          STUDENT_URLS.idCardValueRevoke(classId, studentId, key),
        )
      ).data,

    verifyCard: async (token: string) =>
      (
        await client.get<ApiDetailResponse<IdCardVerification>>(
          STORE.ID_CARD_VERIFY(token),
        )
      ).data,
  };
}

export type IdCardFieldApi = ReturnType<typeof createIdCardFieldApi>;
