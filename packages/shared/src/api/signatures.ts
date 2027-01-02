/**
 * Shared API - the picture a drawn or typed signature becomes, for previews, and the school
 * admin's own saved signature. Other forms send the draft itself when saving (e.g.
 * `signature.<key>` for ID card details).
 */

import type { AxiosInstance } from "axios";
import { API_ENDPOINTS } from "../constants/api-endpoints";
import type { ApiDetailResponse } from "../types/common";
import type { SignatureDraft } from "../types/signature";

/** The saved signature picture (a PNG of the ink on a clear background). */
export interface SavedSignature {
  public_id: string;
  url: string;
  created_at: string;
}

/**
 * A new signature to save: a drawn or typed draft, or a picture of one on paper (a File
 * on the web, `{ uri, name, type }` in the app).
 */
export type SignatureUpload =
  | { draft: SignatureDraft; file?: null }
  | { draft?: null; file: Blob | { uri: string; name: string; type: string } };

function signatureForm(upload: SignatureUpload): FormData {
  const form = new FormData();
  if (upload.file) {
    form.append("file", upload.file as Blob);
  } else if (upload.draft) {
    form.append("signature", JSON.stringify(upload.draft));
  }
  return form;
}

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

    /** The signed-in school admin's saved signature, or null. */
    getMine: async () =>
      (
        await client.get<ApiDetailResponse<SavedSignature | null>>(
          API_ENDPOINTS.ATTACHMENTS.MY_SIGNATURE,
        )
      ).data,

    saveMine: async (upload: SignatureUpload) =>
      (
        await client.put<ApiDetailResponse<SavedSignature>>(
          API_ENDPOINTS.ATTACHMENTS.MY_SIGNATURE,
          signatureForm(upload),
          { headers: { "Content-Type": "multipart/form-data" } },
        )
      ).data,

    removeMine: async () =>
      (
        await client.delete<ApiDetailResponse<null>>(
          API_ENDPOINTS.ATTACHMENTS.MY_SIGNATURE,
        )
      ).data,
  };
}

export type SignatureApi = ReturnType<typeof createSignatureApi>;
