/**
 * Timetable Grid Component
 * Weekly calendar-style timetable view with inline subject assignment.
 *
 * - Color-coded subject cards (like a modern calendar)
 * - Teacher avatar + name auto-populated from the subject
 * - Click "+" to assign a subject; teacher appears automatically
 * - Breaks rendered as thin merged rows
 * - Subject color legend at the bottom
 */

import { useMemo, useCallback } from 'react';
import { formatSlotTime } from '@educard/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BookOpen, Clock } from 'lucide-react';
import { useRole } from '@/hooks/use-role';
import {
  getSubjectColor,
  buildSubjectColorMap,
  type SubjectColorScheme,
} from '@/constants/subject-colors';
import { TimetablePdfExport } from '@/components/export';
import { useTimetableCopy } from '../hooks/use-timetable-copy';
import { type ClassTimetableResponse, DAY_LABELS, DAY_SHORT_LABELS, BREAK_TYPES } from '../types';
import {
  BreakCell,
  BreakRow,
  EmptyTimetable,
  PeriodCell,
  TimetableGridSkeleton,
} from './timetable-cells';
import {
  buildExportData,
  countAssigned,
  countPeriods,
  getActiveDays,
  gridStyle,
  isSharedBreak,
  referenceSlots,
} from './timetable-grid-utils';

interface TimetableGridProps {
  timetable: ClassTimetableResponse;
  isLoading?: boolean;
  readOnly?: boolean;
}

export function TimetableGrid({ timetable, isLoading, readOnly }: Readonly<TimetableGridProps>) {
  const { isAdmin: isAdminRole } = useRole();
  const isAdmin = isAdminRole && !readOnly;
  const { copySource, handleStartCopy, handleQuickCopy, handleCancelCopy } = useTimetableCopy(
    timetable.class_public_id
  );
  const activeDays = useMemo(
    () => (timetable.days ? getActiveDays(timetable.days) : []),
    [timetable.days]
  );

  const subjectColorMap = useMemo(() => {
    if (!timetable.days) {
      return new Map<string, SubjectColorScheme>();
    }
    const allNames: (string | null)[] = [];
    for (const daySlots of Object.values(timetable.days)) {
      for (const slot of daySlots) {
        allNames.push(slot.subject_name);
      }
    }
    return buildSubjectColorMap(allNames);
  }, [timetable.days]);

  const handleChanged = useCallback(() => {}, []);

  if (isLoading) {
    return <TimetableGridSkeleton />;
  }
  if (!timetable.class_group || Object.keys(timetable.days).length === 0) {
    return <EmptyTimetable timetable={timetable} />;
  }

  const refSlots = referenceSlots(timetable.days, activeDays);
  const periodsPerDay = countPeriods(refSlots);
  const totalAssignable = periodsPerDay * activeDays.length;
  const totalAssigned = countAssigned(timetable.days, activeDays);
  const exportData = buildExportData(timetable, activeDays, totalAssigned, totalAssignable);

  return (
    <Card className="overflow-hidden rounded-2xl border-0 shadow-lg">
      <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-white pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-xl font-bold text-slate-800">
              {timetable.class} — Weekly Timetable
            </CardTitle>
            {!!timetable.class_group && (
              <p className="mt-1 text-sm text-slate-500">
                Group:{' '}
                <span className="font-medium text-slate-700">{timetable.class_group.name}</span>
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="border-indigo-200 bg-indigo-50 text-indigo-700">
              <BookOpen className="mr-1 h-3 w-3" />
              {totalAssigned}/{totalAssignable} assigned
            </Badge>
            <Badge variant="outline" className="border-slate-200 bg-white">
              {periodsPerDay} periods/day
            </Badge>
            <Badge variant="outline" className="border-slate-200 bg-white">
              {activeDays.length} days/week
            </Badge>
            <TimetablePdfExport data={exportData} />
          </div>
        </div>
      </CardHeader>

      <CardContent className="overflow-x-auto p-3 sm:p-5">
        <div className="min-w-[520px] sm:min-w-[700px]">
          {copySource && (
            <div
              data-copy-preserve="true"
              className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-indigo-200 bg-indigo-50 px-3 py-2"
            >
              <div className="text-sm text-indigo-700">
                <span className="font-semibold">Copy mode:</span> {copySource.subjectName}
                {copySource.teacherName ? ` · ${copySource.teacherName}` : ''}
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 border-indigo-200 bg-white text-xs text-indigo-700 hover:bg-indigo-50"
                onClick={handleCancelCopy}
              >
                Cancel copy
              </Button>
            </div>
          )}

          {/* Day headers */}
          <div className="mb-2 grid gap-1.5" style={gridStyle(activeDays.length)}>
            <div className="flex items-center justify-center rounded-lg bg-indigo-600 px-2 py-3.5 shadow-sm">
              <Clock className="mr-1.5 h-3.5 w-3.5 text-white/80" />
              <span className="text-[11px] font-bold tracking-wider text-white uppercase">
                Time
              </span>
            </div>
            {activeDays.map((day) => (
              <div
                key={day}
                className="flex items-center justify-center rounded-lg bg-indigo-600 px-2 py-3.5 shadow-sm"
              >
                <span className="hidden text-[11px] font-bold tracking-wider text-white uppercase sm:inline">
                  {DAY_LABELS[day]}
                </span>
                <span className="text-[11px] font-bold tracking-wider text-white uppercase sm:hidden">
                  {DAY_SHORT_LABELS[day]}
                </span>
              </div>
            ))}
          </div>

          {/* Slot rows */}
          {refSlots.map((refSlot, idx) => {
            if (isSharedBreak(timetable.days, activeDays, refSlot, idx)) {
              return (
                <BreakRow key={refSlot.public_id} slot={refSlot} colCount={activeDays.length} />
              );
            }
            return (
              <div
                key={refSlot.public_id}
                className="mb-1.5 grid gap-1.5"
                style={gridStyle(activeDays.length)}
              >
                <div className="flex flex-col items-center justify-center rounded-lg bg-slate-100/80 px-1 py-2 text-center">
                  <span className="text-[11px] font-bold text-slate-700">{refSlot.label}</span>
                  <span className="mt-0.5 text-[10px] font-medium text-slate-500">
                    {formatSlotTime(refSlot.start_time)}
                  </span>
                  <span className="text-[10px] font-medium text-slate-500">
                    {formatSlotTime(refSlot.end_time)}
                  </span>
                </div>
                {activeDays.map((day) => {
                  const daySlots = timetable.days[String(day)] ?? [];
                  const slot = daySlots[idx];
                  if (!slot) {
                    return (
                      <div
                        key={day}
                        className="min-h-[88px] rounded-xl border border-slate-200 bg-slate-50/50"
                      />
                    );
                  }
                  if (BREAK_TYPES.has(slot.slot_type)) {
                    return <BreakCell key={day} slot={slot} />;
                  }
                  const color =
                    subjectColorMap.get(slot.subject_name ?? '') ??
                    getSubjectColor(slot.subject_name);
                  return (
                    <div key={day} className="min-h-[88px]">
                      <PeriodCell
                        slot={slot}
                        color={color}
                        classPublicId={timetable.class_public_id}
                        onChanged={handleChanged}
                        isAdmin={isAdmin}
                        copySource={copySource}
                        onStartCopy={handleStartCopy}
                        onQuickCopy={handleQuickCopy}
                      />
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
