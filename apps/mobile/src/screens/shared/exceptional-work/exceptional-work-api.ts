import { createAttendanceApi } from '@educard/shared';

import { apiClient } from '@/api/client';

const attendanceApi = createAttendanceApi(apiClient);

export interface CalendarException {
  public_id: string;
  date: string;
  override_type: 'FORCE_WORKING' | 'FORCE_HOLIDAY';
  reason: string;
  is_applicable_to_all_classes: boolean;
  is_applicable_to_all_teachers: boolean;
  classes?: { public_id: string; display_name: string }[];
  created_at: string;
  created_by_public_id?: string | null;
}

export interface CalendarExceptionCreate {
  date: string;
  override_type: 'FORCE_WORKING' | 'FORCE_HOLIDAY';
  reason: string;
  is_applicable_to_all_classes: boolean;
  is_applicable_to_all_teachers: boolean;
  classes?: string[];
}

export const getCalendarExceptions = async (): Promise<CalendarException[]> => {
  // Public endpoint: readable by students/parents; the admin one rejects them.
  const body = await attendanceApi.exceptions<any>();
  return body.data?.results || body.results || body.data || body;
};

export const createCalendarException = async (
  data: CalendarExceptionCreate,
): Promise<CalendarException> => {
  const body = await attendanceApi.createException<any>(data);
  return body.data || body;
};

export const deleteCalendarException = async (id: string): Promise<void> => {
  await attendanceApi.removeException(id);
};
