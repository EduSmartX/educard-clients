/**
 * Cells of the weekly timetable grid: break cells and rows, the period card (with copy
 * and remove actions), the loading skeleton and the not-configured state.
 */
import { formatSlotTime, getInitials } from '@educard/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { AlertTriangle, BookOpen, Clock, Coffee, Copy, X } from 'lucide-react';
import type { SubjectColorScheme } from '@/constants/subject-colors';
import { useDeleteEntry } from '../hooks/mutations';
import {
  type ClassTimetableResponse,
  type ClassTimetableSlot,
  DAY_SHORT_LABELS,
  SLOT_TYPE_LABELS,
} from '../types';
import { AssignmentPopover } from './timetable-assignment-popover';
import { gridStyle, type CopySource } from './timetable-grid-utils';

function BreakIcon({ slotType }: Readonly<{ slotType: ClassTimetableSlot['slot_type'] }>) {
  return slotType === 'assembly' ? (
    <Clock className="h-3.5 w-3.5" />
  ) : (
    <Coffee className="h-3.5 w-3.5" />
  );
}

/** A break that applies to a single day's column (other days have a period here). */
export function BreakCell({ slot }: Readonly<{ slot: ClassTimetableSlot }>) {
  const typeLabel = SLOT_TYPE_LABELS[slot.slot_type] ?? slot.slot_type;
  return (
    <div className="flex min-h-[88px] flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-amber-300 bg-amber-50/70 px-1 py-2 text-center">
      <span className="text-amber-500">
        <BreakIcon slotType={slot.slot_type} />
      </span>
      <span className="text-xs font-semibold text-amber-700">{slot.label || typeLabel}</span>
      <span className="text-[10px] text-amber-500">
        {formatSlotTime(slot.start_time)} – {formatSlotTime(slot.end_time)}
      </span>
    </div>
  );
}

export function BreakRow({
  slot,
  colCount,
}: Readonly<{ slot: ClassTimetableSlot; colCount: number }>) {
  const typeLabel = SLOT_TYPE_LABELS[slot.slot_type] ?? slot.slot_type;
  const icon = <BreakIcon slotType={slot.slot_type} />;

  return (
    <div className="mb-1.5 grid gap-1.5" style={gridStyle(colCount)}>
      <div className="flex flex-col items-center justify-center rounded-lg bg-slate-100/80 px-1 py-2 text-center">
        <span className="text-[10px] font-medium text-slate-600">{slot.label || typeLabel}</span>
        <span className="text-[9px] text-slate-500">{formatSlotTime(slot.start_time)}</span>
        <span className="text-[9px] text-slate-500">{formatSlotTime(slot.end_time)}</span>
      </div>
      <div
        className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-amber-300 bg-amber-50/70 py-2.5"
        style={{ gridColumn: '2 / -1' }}
      >
        <span className="text-amber-500">{icon}</span>
        <span className="text-xs font-semibold text-amber-700">{slot.label || typeLabel}</span>
        <span className="text-[10px] text-amber-500">
          {formatSlotTime(slot.start_time)} – {formatSlotTime(slot.end_time)}
        </span>
      </div>
    </div>
  );
}

/**
 * A subject deleted after assignment is flagged rather than shown as free. An empty slot
 * offers the assignment popover to admins and a plain placeholder to everyone else.
 */
export function PeriodCell({
  slot,
  color,
  classPublicId,
  onChanged,
  isAdmin,
  copySource,
  onStartCopy,
  onQuickCopy,
}: {
  slot: ClassTimetableSlot;
  color: SubjectColorScheme;
  classPublicId: string;
  onChanged: () => void;
  isAdmin: boolean;
  copySource: CopySource | null;
  onStartCopy: (source: CopySource) => void;
  onQuickCopy: (slot: ClassTimetableSlot) => void;
}) {
  const deleteEntry = useDeleteEntry(classPublicId, { onSuccess: onChanged });

  if (!slot.subject_name) {
    if (slot.is_subject_deleted) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50/70 px-2 py-3 text-center">
          <AlertTriangle className="h-4 w-4 text-amber-500" />
          <span className="text-[10px] font-semibold text-amber-700">Deleted Subject</span>
          {isAdmin && (
            <AssignmentPopover slot={slot} classPublicId={classPublicId} onAssigned={onChanged} />
          )}
        </div>
      );
    }

    if (!isAdmin) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/30 px-2 py-3">
          <span className="text-[10px] text-slate-300">No assignment</span>
        </div>
      );
    }
    if (copySource) {
      return (
        <button
          type="button"
          data-timetable-cell="true"
          onClick={() => onQuickCopy(slot)}
          className="flex h-full w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-indigo-300 bg-indigo-50/70 px-2 py-3 text-center transition-all hover:border-indigo-500 hover:bg-indigo-50 hover:shadow-sm"
          title={`Copy ${copySource.subjectName} here`}
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100/90">
            <Copy className="h-4 w-4 text-indigo-500" />
          </div>
          <span className="text-[10px] font-semibold text-indigo-500">Paste</span>
          <span className="max-w-full truncate text-[9px] text-indigo-400">
            {copySource.subjectName}
          </span>
        </button>
      );
    }

    return <AssignmentPopover slot={slot} classPublicId={classPublicId} onAssigned={onChanged} />;
  }

  return (
    <div
      data-timetable-cell="true"
      className={`group relative flex h-full flex-col rounded-xl border border-l-4 ${color.border} ${color.bg} px-3 py-2.5 transition-all hover:shadow-md ${
        copySource?.subjectPublicId === slot.subject_public_id
          ? 'ring-2 ring-indigo-400 ring-offset-2'
          : ''
      }`}
    >
      {isAdmin && (
        <>
          {!!slot.subject_public_id && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onStartCopy({
                  subjectPublicId: slot.subject_public_id ?? '',
                  subjectName: slot.subject_name ?? '',
                  teacherName: slot.teacher_name,
                });
              }}
              className="absolute -top-1.5 right-6 z-10 hidden h-5 w-5 items-center justify-center rounded-full bg-indigo-500 text-white shadow-sm transition-all group-hover:flex hover:bg-indigo-600"
              title="Copy this subject to other periods"
            >
              <Copy className="h-3 w-3" />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (slot.entry_public_id) {
                deleteEntry.mutate(slot.entry_public_id);
              }
            }}
            className="absolute -top-1.5 -right-1.5 z-10 hidden h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white shadow-sm transition-all group-hover:flex hover:bg-red-600"
            title="Remove assignment"
          >
            <X className="h-3 w-3" />
          </button>
        </>
      )}

      <span className={`text-[10px] font-semibold ${color.text} opacity-60`}>
        {formatSlotTime(slot.start_time)} – {formatSlotTime(slot.end_time)}
      </span>

      <span className={`mt-0.5 text-sm leading-tight font-bold ${color.text}`}>
        {slot.subject_name}
      </span>

      {!!(slot.teacher_name || slot.coordinator_name) && (
        <div className="mt-auto flex items-center gap-1.5 pt-2">
          <Avatar className="h-5 w-5 shadow-sm">
            <AvatarFallback className={`${color.light} text-[8px] font-bold ${color.text}`}>
              {getInitials(slot.teacher_name || slot.coordinator_name || '')}
            </AvatarFallback>
          </Avatar>
          <span className={`truncate text-[10px] font-medium ${color.text} opacity-75`}>
            {slot.teacher_name || slot.coordinator_name}
          </span>
        </div>
      )}

      {!!slot.room && (
        <span
          className={`mt-1.5 self-start rounded-md px-1.5 py-0.5 text-[9px] font-semibold ${color.badge}`}
        >
          📍 {slot.room}
        </span>
      )}

      {isAdmin && copySource?.subjectPublicId === slot.subject_public_id && (
        <span className="mt-2 inline-flex self-start rounded-full bg-indigo-500/10 px-2 py-0.5 text-[9px] font-semibold text-indigo-600">
          Copy source
        </span>
      )}
    </div>
  );
}

export function TimetableGridSkeleton() {
  return (
    <div className="space-y-3 p-4">
      <div className="flex gap-2">
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="h-10 flex-1 rounded-lg" />
        ))}
      </div>
      {Array.from({ length: 6 }).map((_, row) => (
        <div key={row} className="flex gap-2">
          <Skeleton className="h-6 w-[90px] rounded-lg" />
          {Array.from({ length: 6 }).map((_, col) => (
            <Skeleton key={col} className="h-20 flex-1 rounded-xl" />
          ))}
        </div>
      ))}
    </div>
  );
}

const DEFAULT_DAYS = [0, 1, 2, 3, 4, 5];

/** Empty grid with default days (Mon-Sat) and a "not configured" message. */
export function EmptyTimetable({ timetable }: Readonly<{ timetable: ClassTimetableResponse }>) {
  return (
    <Card className="overflow-hidden shadow-sm">
      <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-gray-50 pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl">
              {timetable.class ?? 'Class'} — Weekly Timetable
            </CardTitle>
            {!!timetable.class_group && (
              <p className="text-muted-foreground mt-0.5 text-sm">
                Group: {timetable.class_group.name}
              </p>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        {/* Day headers */}
        <div className="mb-3 grid gap-1.5" style={gridStyle(DEFAULT_DAYS.length)}>
          <div className="flex items-center justify-center rounded-lg bg-gradient-to-b from-indigo-500 to-indigo-600 px-2 py-2.5">
            <Clock className="h-3.5 w-3.5 text-white" />
            <span className="ml-1 text-[10px] font-bold tracking-wider text-white uppercase">
              Time
            </span>
          </div>
          {DEFAULT_DAYS.map((day) => (
            <div
              key={day}
              className="flex items-center justify-center rounded-lg bg-gradient-to-b from-indigo-500 to-indigo-600 px-2 py-2.5"
            >
              <span className="text-[11px] font-bold tracking-wider text-white uppercase">
                {DAY_SHORT_LABELS[day]}
              </span>
            </div>
          ))}
        </div>
        {/* Empty message */}
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
            <BookOpen className="h-7 w-7 text-slate-400" />
          </div>
          <h3 className="text-base font-semibold text-gray-700">No Timetable Configured</h3>
          <p className="text-muted-foreground mt-1 max-w-sm text-sm">
            This class doesn&apos;t have time slots configured yet. Set up a class group and define
            periods in Timetable Setup.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
