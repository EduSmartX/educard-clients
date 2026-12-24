/**
 * API functions for Exceptional Work Policy (Calendar Exceptions)
 * Uses public endpoints for read operations (all users) and admin endpoints for write operations (admin only)
 */

import api from '@/lib/api';
import { createAttendanceApi } from '@educard/shared';
import type {
  CalendarException,
  CalendarExceptionCreate,
  CalendarExceptionFilters,
  CalendarExceptionListResponse,
  CalendarExceptionUpdate,
} from '../types';

const attendanceApi = createAttendanceApi(api);

/**
 * Fetch paginated list of calendar exceptions with optional filters
 * Uses public endpoint accessible to all authenticated users
 */
export async function fetchCalendarExceptions(
  filters?: CalendarExceptionFilters
): Promise<CalendarExceptionListResponse> {
  const params = new URLSearchParams();

  if (filters?.override_type) {
    params.append('override_type', filters.override_type);
  }
  if (filters?.from_date) {
    params.append('from_date', filters.from_date);
  }
  if (filters?.to_date) {
    params.append('to_date', filters.to_date);
  }
  if (filters?.classes && filters.classes.length > 0) {
    // Backend expects comma-separated class IDs
    params.append('classes', filters.classes.join(','));
  }
  if (filters?.page) {
    params.append('page', filters.page.toString());
  }
  if (filters?.page_size) {
    params.append('page_size', filters.page_size.toString());
  }
  if (filters?.ordering) {
    params.append('ordering', filters.ordering);
  }

  return attendanceApi.exceptions<CalendarExceptionListResponse>(params);
}

/**
 * Fetch a single calendar exception by public_id
 * Uses public endpoint for reading
 */
export async function fetchCalendarException(publicId: string): Promise<CalendarException> {
  const body = await attendanceApi.exception<{ data: CalendarException }>(publicId);
  return body.data;
}

/**
 * Create a new calendar exception (Admin only)
 */
export async function createCalendarException(
  data: CalendarExceptionCreate
): Promise<CalendarException> {
  const body = await attendanceApi.createException<{ data: CalendarException }>(data);
  return body.data;
}

/**
 * Update an existing calendar exception (Admin only)
 */
export async function updateCalendarException(
  publicId: string,
  data: CalendarExceptionUpdate
): Promise<CalendarException> {
  const body = await attendanceApi.updateException<{ data: CalendarException }>(publicId, data);
  return body.data;
}

/**
 * Delete a calendar exception (Admin only)
 */
export async function deleteCalendarException(publicId: string): Promise<void> {
  await attendanceApi.removeException(publicId);
}
