/**
 * A student's attendance month grid, its legend and the academic-year progress list.
 * Shared by the student portal and the staff attendance report so both read the same.
 */
import { motion } from 'framer-motion';
import { WEEKDAY_NAMES_SHORT, toApiDate } from '@educard/shared';
import { Skeleton } from '@/components/ui/skeleton';
import type { CalendarDay, YearlyReport } from './api';

function getStatusColor(status: CalendarDay['status']) {
  switch (status) {
    case 'present':
      return 'bg-emerald-400 text-white';
    case 'absent':
      return 'bg-red-400 text-white';
    case 'half_day':
      return 'bg-amber-400 text-white';
    case 'leave':
      return 'bg-violet-300 text-violet-900';
    case 'holiday':
      return 'bg-sky-200 text-sky-700';
    case 'weekend':
      return 'bg-gray-100 text-gray-400';
    default:
      return 'bg-gray-50 text-gray-300';
  }
}

function getStatusEmoji(status: CalendarDay['status']) {
  switch (status) {
    case 'present':
      return '🌻';
    case 'absent':
      return '🌧️';
    case 'half_day':
      return '🌤️';
    case 'leave':
      return '🏡';
    case 'holiday':
      return '🎉';
    default:
      return '';
  }
}

/** Statuses that get no hover emoji (nothing happened that day yet). */
const QUIET_STATUSES: ReadonlySet<CalendarDay['status']> = new Set([
  'not_marked',
  'weekend',
  'upcoming',
]);

const LEGEND: ReadonlyArray<{ label: string; swatch: string }> = [
  { label: 'Present', swatch: 'bg-emerald-400' },
  { label: 'Absent', swatch: 'bg-red-400' },
  { label: 'Half Day', swatch: 'bg-amber-400' },
  { label: 'Leave', swatch: 'bg-violet-300' },
  { label: 'Holiday', swatch: 'bg-sky-200' },
];

export function AttendanceCalendarLegend() {
  return (
    <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-500">
      {LEGEND.map(({ label, swatch }) => (
        <span key={label} className="flex items-center gap-1">
          <span className={`h-3 w-3 rounded-full ${swatch}`} /> {label}
        </span>
      ))}
    </div>
  );
}

/** One month of days coloured by status; `month` is 1-12. */
export function AttendanceCalendarGrid({
  isLoading,
  year,
  month,
  calendar,
}: Readonly<{
  isLoading: boolean;
  year: number;
  month: number;
  calendar: CalendarDay[] | undefined;
}>) {
  if (isLoading) {
    return <Skeleton className="h-64 w-full rounded-xl" />;
  }
  const firstDayOfMonth = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const todayStr = toApiDate(new Date());

  return (
    <div className="grid grid-cols-7 gap-1">
      {WEEKDAY_NAMES_SHORT.map((d) => (
        <div key={d} className="py-2 text-center text-xs font-semibold text-gray-400">
          {d}
        </div>
      ))}
      {Array.from({ length: firstDayOfMonth }).map((_, i) => {
        const paddingDate = new Date(year, month - 1, 1 - (firstDayOfMonth - i));
        return <div key={paddingDate.toISOString()} />;
      })}
      {Array.from({ length: daysInMonth }).map((_, i) => {
        const dayNum = i + 1;
        const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
        const dayData = calendar?.find((d) => d.date === dateStr);
        const status = dayData?.status || 'not_marked';
        const isToday = dateStr === todayStr;

        return (
          <div
            key={dayNum}
            className={`group relative flex h-10 items-center justify-center rounded-lg text-sm font-medium transition-all ${getStatusColor(status)} ${isToday ? 'ring-2 ring-pink-400 ring-offset-1' : ''}`}
            title={dayData?.holiday_name || status.replace('_', ' ')}
          >
            {dayNum}
            {!QUIET_STATUSES.has(status) && (
              <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-sm opacity-0 transition-opacity group-hover:opacity-100">
                {getStatusEmoji(status)}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Month-by-month bars for the academic year, with the overall total. */
export function YearlyProgressList({
  isLoading,
  yearly,
}: Readonly<{ isLoading: boolean; yearly: YearlyReport | undefined }>) {
  if (isLoading) {
    return <Skeleton className="h-48 w-full rounded-xl" />;
  }
  if (!yearly?.monthly_data?.length) {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        <span className="text-4xl">🌱</span>
        <p className="text-sm text-gray-500">No attendance data yet for this academic year</p>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {yearly.monthly_data.map((m) => (
        <div key={`${m.year}-${m.month_number}`} className="flex items-center gap-3">
          <span className="w-12 text-xs font-medium text-gray-500">{m.month_name.slice(0, 3)}</span>
          <div className="relative h-6 flex-1 overflow-hidden rounded-full bg-gray-100">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${m.percentage}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-emerald-400 to-teal-500"
            />
            <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-gray-700">
              {m.percentage.toFixed(0)}%
            </span>
          </div>
          <span className="w-16 text-right text-xs text-gray-400">
            {m.present_days}/{m.working_days}
          </span>
        </div>
      ))}
      <div className="mt-4 flex items-center gap-3 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 p-3">
        <span className="text-lg">🏆</span>
        <span className="text-sm font-semibold text-gray-700">
          Overall: {yearly.total_summary.overall_percentage.toFixed(1)}%
        </span>
        <span className="text-xs text-gray-500">
          ({yearly.total_summary.total_present_days}/{yearly.total_summary.total_working_days} days)
        </span>
      </div>
    </div>
  );
}
