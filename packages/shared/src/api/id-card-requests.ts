/**
 * Shared API - the school's own ID card artwork: send it to EduCard with design notes,
 * follow its progress, edit or withdraw it, and approve the sample cards or ask for
 * changes. Used by web and mobile, each with its own axios client; files are a web
 * File/Blob or React Native's `{ uri, name, type }`.
 */

import type { AxiosInstance } from "axios";
import { API_ENDPOINTS } from "../constants/api-endpoints";
import type { ApiDetailResponse, ApiMessageResponse } from "../types/common";
import type {
  DesignRequestPayload,
  IdCardDesignRequest,
  IdCardDesignRequestDetail,
} from "../types/store";
import type { UploadFile } from "./platform";

const STORE = API_ENDPOINTS.STORE;
const MULTIPART = { headers: { "Content-Type": "multipart/form-data" } };

export interface DesignRequestFiles {
  front?: UploadFile | null;
  back?: UploadFile | null;
}

function requestForm(
  payload: Partial<DesignRequestPayload>,
  files: DesignRequestFiles,
): FormData {
  const form = new FormData();
  if (payload.name !== undefined) {
    form.append("name", payload.name);
  }
  if (payload.notes !== undefined) {
    form.append("notes", payload.notes);
  }
  if (payload.product_public_id !== undefined) {
    form.append("product_public_id", payload.product_public_id);
  }
  if (payload.class_public_ids !== undefined) {
    if (payload.class_public_ids.length === 0) {
      form.append("whole_school", "true");
    }
    for (const classId of payload.class_public_ids) {
      form.append("class_public_ids", classId);
    }
  }
  if (files.front) {
    form.append("image", files.front as Blob);
  }
  if (files.back) {
    form.append("back_image", files.back as Blob);
  }
  return form;
}

export function createIdCardRequestApi(client: AxiosInstance) {
  return {
    /** `stage: "open"` leaves out the requests already Ready. */
    fetchRequests: async (params?: { stage?: string }) =>
      (
        await client.get<ApiDetailResponse<IdCardDesignRequest[]>>(
          STORE.ID_CARD_REQUESTS,
          { params },
        )
      ).data,
    fetchRequest: async (id: string) =>
      (
        await client.get<ApiDetailResponse<IdCardDesignRequestDetail>>(
          STORE.ID_CARD_REQUEST(id),
        )
      ).data,
    /** Both sides of the card are required when sending a new request. */
    submitRequest: async (
      payload: DesignRequestPayload,
      files: Required<DesignRequestFiles>,
    ) =>
      (
        await client.post<ApiDetailResponse<IdCardDesignRequestDetail>>(
          STORE.ID_CARD_REQUESTS,
          requestForm(payload, files),
          MULTIPART,
        )
      ).data,
    /** Send only what changed; new artwork sends the request back to Submitted. */
    updateRequest: async (
      id: string,
      payload: Partial<DesignRequestPayload>,
      files: DesignRequestFiles = {},
    ) =>
      (
        await client.patch<ApiDetailResponse<IdCardDesignRequestDetail>>(
          STORE.ID_CARD_REQUEST(id),
          requestForm(payload, files),
          MULTIPART,
        )
      ).data,
    withdrawRequest: async (id: string) =>
      (await client.delete<ApiMessageResponse>(STORE.ID_CARD_REQUEST(id))).data,
    /** `replace` once the school confirmed taking classes from another design. */
    approveRequest: async (id: string, replace = false) =>
      (
        await client.post<ApiDetailResponse<IdCardDesignRequestDetail>>(
          STORE.ID_CARD_REQUEST_APPROVE(id),
          replace ? { replace: true } : undefined,
        )
      ).data,
    requestChanges: async (id: string, note: string) =>
      (
        await client.post<ApiDetailResponse<IdCardDesignRequestDetail>>(
          STORE.ID_CARD_REQUEST_CHANGES(id),
          { note },
        )
      ).data,
  };
}

export type IdCardRequestApi = ReturnType<typeof createIdCardRequestApi>;
