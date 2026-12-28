/**
 * Shared API - the picture a drawn or typed signature becomes, for previews. Forms send
 * the draft itself when saving (e.g. `signature.<key>` for ID card details).
 */

import type { AxiosInstance } from "axios";
import { API_ENDPOINTS } from "../constants/api-endpoints";
import type { ApiDetailResponse } from "../types/common";
import type { SignatureDraft } from "../types/signature";

export function createSignatureApi(client: AxiosInstance) {
  return {
    /** A data URI of the PNG the server will store. */
    preview: async (draft: SignatureDraft) =>
      (
        await client.post<ApiDetailResponse<{ image: string }>>(
          API_ENDPOINTS.ATTACHMENTS.SIGNATURE_PREVIEW,
          draft,
        )
      ).data,
  };
}

export type SignatureApi = ReturnType<typeof createSignatureApi>;
