/**
 * Holiday Calendar API Functions
 * Handles all API calls for organization holiday calendar, through the shared holidays API
 * (reads use the endpoints open to all users, writes the admin endpoints).
 */

import { createHolidaysApi } from '@educard/shared';
import api from '../../../lib/api';
import type {
  CreateHolidayPayload,
  FetchHolidaysParams,
  HolidayListResponse,
  HolidayResponse,
  UpdateHolidayPayload,
  WorkingDayPolicyListResponse,
  BulkUploadResult,
} from '../types';

const holidaysApi = createHolidaysApi(api);

// ============================================================================
// Holiday CRUD Operations
// ============================================================================

/**
 * Fetch holidays with optional filters
 * Uses public endpoint accessible to all authenticated users
 */
export async function fetchHolidays(params?: FetchHolidaysParams): Promise<HolidayListResponse> {
  const queryParams = new URLSearchParams();

  if (params?.from_date) {
    queryParams.append('from_date', params.from_date);
  }
  if (params?.to_date) {
    queryParams.append('to_date', params.to_date);
  }
  if (params?.holiday_type) {
    queryParams.append('holiday_type', params.holiday_type);
  }
  if (params?.ordering) {
    queryParams.append('ordering', params.ordering);
  }
  if (params?.page) {
    queryParams.append('page', params.page.toString());
  }
  if (params?.page_size) {
    queryParams.append('page_size', params.page_size.toString());
  }

  return holidaysApi.list<HolidayListResponse>(queryParams);
}

/**
 * Fetch a single holiday by ID
 * Uses public endpoint for read operations
 */
export async function fetchHoliday(id: string): Promise<HolidayResponse> {
  return holidaysApi.get<HolidayResponse>(id);
}

/**
 * Create a new holiday (Admin only)
 */
export async function createHoliday(payload: CreateHolidayPayload): Promise<HolidayResponse> {
  return holidaysApi.create<HolidayResponse>(payload);
}

/**
 * Create multiple holidays at once (Admin only)
 */
export async function createHolidaysBulk(
  payloads: CreateHolidayPayload[]
): Promise<HolidayResponse> {
  return holidaysApi.create<HolidayResponse>(payloads);
}

/**
 * Update an existing holiday (Admin only)
 */
export async function updateHoliday(
  id: string,
  payload: Partial<UpdateHolidayPayload>
): Promise<HolidayResponse> {
  return holidaysApi.update<HolidayResponse>(id, payload);
}

/**
 * Delete a holiday (Admin only)
 */
export async function deleteHoliday(id: string): Promise<void> {
  await holidaysApi.remove(id);
}

// ============================================================================
// Bulk Operations (Admin only)
// ============================================================================

/**
 * Download holiday template Excel file (Admin only)
 */
export async function downloadHolidayTemplate(): Promise<Blob> {
  return holidaysApi.template();
}

/**
 * Upload bulk holidays from Excel file (Admin only)
 */
export async function bulkUploadHolidays(
  file: File
): Promise<{ success: boolean; message: string; data: BulkUploadResult; code: number }> {
  const formData = new FormData();
  formData.append('file', file);

  return holidaysApi.bulkUpload(formData);
}

// ============================================================================
// Working Day Policy
// ============================================================================

/**
 * Fetch working day policy (public endpoint)
 */
export async function fetchWorkingDayPolicy(): Promise<WorkingDayPolicyListResponse> {
  return holidaysApi.policies<WorkingDayPolicyListResponse>();
}

/**
 * Send holiday notification for selected holidays (Admin only)
 */
export async function sendHolidayNotification(
  holidayIds: string[]
): Promise<{ message: string; data: { count: number } }> {
  return holidaysApi.sendNotification(holidayIds);
}
