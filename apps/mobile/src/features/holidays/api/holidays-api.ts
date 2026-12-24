/**
 * Holiday Calendar — API Layer
 *
 * Types are now imported from @educard/shared for consistency
 */

import {
  type Holiday,
  type HolidayListParams,
  type HolidayCreatePayload,
  type HolidayUpdatePayload,
  type WorkingDayPolicy,
  type WorkingDayPolicyCreatePayload,
  type SaturdayOffPatternType,
  type ApiListResponse,
  type ApiDetailResponse,
  HOLIDAY_URLS,
  createHolidaysApi,
  withWholeList,
} from '@educard/shared';

import { apiClient } from '@/api/client';
import {
  safeDeleteVoid,
  bulkUploadExcel,
  type BulkUploadResponse,
} from '@/api/shared-api-utils';

const holidaysApi = createHolidaysApi(apiClient);

// Re-export types for external use with backward-compatible names
export type {
  Holiday,
  WorkingDayPolicy,
  HolidayTypeValue,
} from '@educard/shared';
export type FetchHolidaysParams = HolidayListParams;
export type CreateHolidayPayload = HolidayCreatePayload;
export type UpdateHolidayPayload = HolidayUpdatePayload;
export type SaturdayOffPattern = SaturdayOffPatternType;

// Re-export constants
export { HolidayType, HolidayTypeLabels } from '@educard/shared';

// ============================================================================
// Holidays API
// ============================================================================

/** Holiday list; a page_size above 100 returns every holiday (withWholeList). */
export function getHolidays(
  params?: FetchHolidaysParams,
): Promise<ApiListResponse<Holiday>> {
  return withWholeList(params ?? {}, getHolidaysPage);
}

async function getHolidaysPage(
  params?: FetchHolidaysParams,
): Promise<ApiListResponse<Holiday>> {
  const queryParams = new URLSearchParams();
  if (params?.from_date) queryParams.append('from_date', params.from_date);
  if (params?.to_date) queryParams.append('to_date', params.to_date);
  if (params?.holiday_type)
    queryParams.append('holiday_type', params.holiday_type);
  if (params?.ordering) queryParams.append('ordering', params.ordering);
  if (params?.page) queryParams.append('page', params.page.toString());
  if (params?.page_size)
    queryParams.append('page_size', params.page_size.toString());

  return holidaysApi.list<ApiListResponse<Holiday>>(queryParams);
}

export async function getHolidayById(
  id: string,
): Promise<ApiDetailResponse<Holiday>> {
  return holidaysApi.get<ApiDetailResponse<Holiday>>(id);
}

export async function createHoliday(
  data: CreateHolidayPayload,
): Promise<ApiDetailResponse<Holiday>> {
  return holidaysApi.create<ApiDetailResponse<Holiday>>(data);
}

export async function updateHoliday(
  id: string,
  data: Partial<CreateHolidayPayload>,
): Promise<ApiDetailResponse<Holiday>> {
  return holidaysApi.update<ApiDetailResponse<Holiday>>(id, data);
}

export async function deleteHoliday(id: string): Promise<void> {
  return safeDeleteVoid(() => holidaysApi.remove(id));
}

// ============================================================================
// Working Day Policy API
// ============================================================================

export async function getWorkingDayPolicy(): Promise<
  ApiListResponse<WorkingDayPolicy>
> {
  return holidaysApi.policies<ApiListResponse<WorkingDayPolicy>>();
}

// Type re-exported from shared above
export type CreateWorkingDayPolicyPayload = WorkingDayPolicyCreatePayload;

export async function createWorkingDayPolicy(
  data: CreateWorkingDayPolicyPayload,
): Promise<ApiDetailResponse<WorkingDayPolicy>> {
  return holidaysApi.createPolicy<ApiDetailResponse<WorkingDayPolicy>>(data);
}

export async function updateWorkingDayPolicy(
  id: string,
  data: Partial<CreateWorkingDayPolicyPayload>,
): Promise<ApiDetailResponse<WorkingDayPolicy>> {
  return holidaysApi.updatePolicy<ApiDetailResponse<WorkingDayPolicy>>(
    id,
    data,
  );
}

// ============================================================================
// Bulk Upload API
// ============================================================================

/**
 * Download the holiday bulk import template and save it (Downloads on Android, share on iOS)
 */
export async function downloadHolidayTemplate(): Promise<{
  success: boolean;
  message: string;
  filePath?: string;
}> {
  const { downloadAndSaveFile } = await import('@/utils/download-template');
  return downloadAndSaveFile(
    { url: HOLIDAY_URLS.template },
    'organization_holiday_template.xlsx',
  );
}

/**
 * Bulk upload holidays from Excel file
 */
export async function bulkUploadHolidays(
  fileUri: string,
  fileName: string,
): Promise<BulkUploadResponse> {
  return bulkUploadExcel(holidaysApi.bulkUpload, fileUri, fileName);
}

/**
 * Send holiday notification for selected holidays (Admin only)
 */
export async function sendHolidayNotification(
  holidayIds: string[],
): Promise<{ message: string; data: { count: number } }> {
  return holidaysApi.sendNotification(holidayIds);
}
