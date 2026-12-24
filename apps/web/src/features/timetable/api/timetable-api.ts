/**
 * Timetable API: the shared timetable calls, under the names the web hooks use.
 */

import api from '@/lib/api';
import { API_CONFIG, createTimetableApi } from '@educard/shared';
import type { TimetableEntry } from '../types';

const timetableApi = createTimetableApi({ client: api, heavyTimeout: API_CONFIG.HEAVY_TIMEOUT });

export interface CreateEntryResult {
  entry: TimetableEntry;
  warnings?: string[] | null;
}

export const fetchClassGroups = timetableApi.listClassGroups;
export const fetchClassGroup = timetableApi.getClassGroup;
export const createClassGroup = timetableApi.createClassGroup;
export const updateClassGroup = timetableApi.updateClassGroup;
export const deleteClassGroup = timetableApi.deleteClassGroup;
export const addClassToGroup = timetableApi.addClassToGroup;
export const removeClassFromGroup = timetableApi.removeClassFromGroup;
export const fetchSlots = timetableApi.listSlots;
export const bulkSaveSlots = timetableApi.bulkSaveSlots;
export const clearDaySlots = timetableApi.clearDaySlots;
export const createEntry: (
  data: Parameters<typeof timetableApi.createEntry>[0]
) => Promise<CreateEntryResult> = timetableApi.createEntry;
export const deleteEntry = timetableApi.deleteEntry;
export const fetchClassTimetable = timetableApi.getClassTimetable;
export const fetchClassTimetableForDate = timetableApi.getClassTimetableForDate;
export const fetchClassTimetableForWeek = timetableApi.getClassTimetableForWeek;
export const fetchClassOverrides = timetableApi.listClassOverrides;
export const upsertTimetableOverride = timetableApi.upsertOverride;
export const deleteTimetableOverride = timetableApi.deleteOverride;
export const fetchMyTimetable = timetableApi.getMyTimetable;
export const fetchTeacherTimetable = timetableApi.getTeacherTimetable;
