/**
 * A staff member's attendance totals for a month or a year: the share present and a bar
 * split into present, absent, leave and holiday days.
 */
import { CalendarDays } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface AttendanceTotals {
  total_working_days?: number;
  total_present?: number;
  total_absent?: number;
  total_leaves?: number;
  total_holidays?: number;
}

interface AttendanceSummaryCardProps {
  title: string;
  /** The month or academic year shown, e.g. "December 2026". */
  period: string;
  totals: AttendanceTotals | undefined;
}

export function AttendanceSummaryCard({
  title,
  period,
  totals = {},
}: Readonly<AttendanceSummaryCardProps>) {
  const workingDays = totals.total_working_days ?? 0;
  const percentOf = (days: number) => (workingDays > 0 ? (days / workingDays) * 100 : 0);
  const presentDays = totals.total_present ?? 0;
  const parts = [
    { label: 'Present', days: presentDays, color: 'bg-green-500' },
    { label: 'Absent', days: totals.total_absent ?? 0, color: 'bg-red-500' },
    { label: 'Leave', days: totals.total_leaves ?? 0, color: 'bg-orange-500' },
    { label: 'Holiday', days: totals.total_holidays ?? 0, color: 'bg-purple-500' },
  ];

  return (
    <Card className="border-0 bg-white shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-xl font-bold">
            <CalendarDays className="h-6 w-6 text-blue-600" />
            {title}
          </CardTitle>
          <Badge variant="outline" className="text-sm">
            {period}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="mb-1 text-sm text-gray-600">Attendance Summary</div>
          <div className="mb-2 text-base font-semibold">
            {Math.round(percentOf(presentDays))}% present
          </div>
          <div className="flex h-2 overflow-hidden rounded-full bg-gray-200">
            {parts.map(({ label, days, color }) => (
              <div key={label} className={color} style={{ width: `${percentOf(days)}%` }} />
            ))}
          </div>
          <div className="mt-2 flex items-center gap-4 text-xs text-gray-600">
            {parts.map(({ label, days, color }) => (
              <span key={label} className="flex items-center gap-1">
                <span className={cn('h-3 w-3 rounded-sm', color)} />
                {label} {days}
              </span>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
