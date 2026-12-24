/**
 * Pure helpers for the weekly timetable grid: column layout, the reference day, assignment
 * counts, shared-break detection and the PDF export data.
 */
import type { CSSProperties } from 'react';
import type { TimetableExportData } from '@/components/export';
import { BREAK_TYPES, type ClassTimetableResponse, type ClassTimetableSlot } from '../types';

export type CopySource = {
  subjectPublicId: string;
  subjectName: string;
  teacherName: string | null;
};

type TimetableDays = ClassTimetableResponse['days'];

export function getActiveDays(days: Record<string, ClassTimetableSlot[]>): number[] {
  return Object.keys(days)
    .map(Number)
    .sort((a, b) => a - b);
}

export function gridStyle(dayCount: number): CSSProperties {
  return {
    gridTemplateColumns: `90px repeat(${dayCount}, minmax(0, 1fr))`,
    display: 'grid',
  };
}

/** The day with the most slots; its rows drive the grid. */
export function referenceSlots(days: TimetableDays, activeDays: number[]): ClassTimetableSlot[] {
  const refDay = activeDays.reduce(
    (best, d) => ((days[String(d)]?.length ?? 0) > (days[String(best)]?.length ?? 0) ? d : best),
    activeDays[0]
  );
  return days[String(refDay)] ?? [];
}

export function countPeriods(slots: ClassTimetableSlot[]): number {
  return slots.filter((s) => !BREAK_TYPES.has(s.slot_type)).length;
}

export function countAssigned(days: TimetableDays, activeDays: number[]): number {
  return activeDays.reduce((sum, d) => {
    const ds = days[String(d)] ?? [];
    return sum + ds.filter((s) => !BREAK_TYPES.has(s.slot_type) && s.subject_name).length;
  }, 0);
}

/**
 * Whether a break row can be merged across all days: every day has that same break at
 * this position (days can have different period structures).
 */
export function isSharedBreak(
  days: TimetableDays,
  activeDays: number[],
  refSlot: ClassTimetableSlot,
  idx: number
): boolean {
  return (
    BREAK_TYPES.has(refSlot.slot_type) &&
    activeDays.every((day) => {
      const daySlot = (days[String(day)] ?? [])[idx];
      return (
        !daySlot ||
        (daySlot.slot_type === refSlot.slot_type &&
          daySlot.start_time === refSlot.start_time &&
          daySlot.end_time === refSlot.end_time)
      );
    })
  );
}

export function buildExportData(
  timetable: ClassTimetableResponse,
  activeDays: number[],
  totalAssigned: number,
  totalAssignable: number
): TimetableExportData {
  return {
    title: `${timetable.class} — Weekly Timetable`,
    subtitle: timetable.class_group?.name ? `Group: ${timetable.class_group.name}` : undefined,
    days: activeDays.reduce(
      (acc, dayNum) => {
        const daySlots = timetable.days[String(dayNum)] ?? [];
        acc[dayNum] = {
          slots: daySlots.map((slot) => ({
            slot: {
              slot_label: slot.label,
              start_time: slot.start_time,
              end_time: slot.end_time,
              is_break: BREAK_TYPES.has(slot.slot_type),
              slot_type: slot.slot_type,
            },
            entry: slot.subject_name
              ? {
                  subject_name: slot.subject_name,
                  teacher_name: slot.teacher_name || undefined,
                  room: slot.room || undefined,
                }
              : undefined,
          })),
        };
        return acc;
      },
      {} as TimetableExportData['days'] // NOSONAR
    ),
    activeDays,
    generatedAt: `${totalAssigned}/${totalAssignable} periods assigned`,
  };
}
