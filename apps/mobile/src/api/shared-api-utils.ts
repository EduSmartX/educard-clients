/**
 * Shared API utilities for mobile features
 */

import type {
  ApiMessageResponse,
  ApiScope,
  RequestConfig,
} from '@educard/shared';

import { isAdminRole } from '@/utils/role-utils';

/**
 * Backend namespace for a role: writes always go to admin; reads go to admin for admins
 * and to employee for other staff.
 */
export function roleScope(
  userRole?: string | null,
  isWriteOperation = false,
): ApiScope {
  if (isWriteOperation) return 'admin';
  return isAdminRole(userRole) ? 'admin' : 'employee';
}

/**
 * Safe delete with 204/Network Error handling; `remove` is the shared API's delete call.
 */
export async function safeDelete(
  remove: () => Promise<ApiMessageResponse | undefined>,
  successMessage: string,
): Promise<ApiMessageResponse> {
  try {
    const data = await remove();
    return data || { success: true, message: successMessage };
  } catch (error: unknown) {
    const axiosError = error as {
      response?: { status?: number };
      message?: string;
    };
    const status = axiosError?.response?.status;
    if (status && status >= 200 && status < 300)
      return { success: true, message: successMessage };
    if (axiosError?.message === 'Network Error' && !axiosError?.response)
      return { success: true, message: successMessage };
    throw error;
  }
}

/**
 * Safe delete that returns void (for endpoints that don't return a body)
 */
export async function safeDeleteVoid(
  remove: () => Promise<unknown>,
): Promise<void> {
  try {
    await remove();
  } catch (error: unknown) {
    const axiosError = error as {
      response?: { status?: number };
      message?: string;
    };
    const status = axiosError?.response?.status;
    if (status && status >= 200 && status < 300) return;
    if (axiosError?.message === 'Network Error' && !axiosError?.response)
      return;
    throw error;
  }
}

/**
 * Bulk upload response type shared across features
 */
export interface BulkUploadResponse {
  success: boolean;
  message: string;
  data: {
    created_count?: number;
    successful_count?: number;
    failed_count: number;
    total_rows?: number;
    errors: {
      row: number;
      error: string;
      data?: Record<string, unknown> | null;
    }[];
  };
  code: number;
}

/**
 * Uploads an Excel file from the phone through the shared API's bulk upload call
 */
export async function bulkUploadExcel(
  upload: (
    form: FormData,
    config?: RequestConfig,
  ) => Promise<BulkUploadResponse>,
  fileUri: string,
  fileName: string,
  extraParams?: Record<string, string>,
): Promise<BulkUploadResponse> {
  const formData = new FormData();
  formData.append('file', {
    uri: fileUri,
    name: fileName,
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  } as unknown as Blob);

  return upload(formData, { params: extraParams });
}
