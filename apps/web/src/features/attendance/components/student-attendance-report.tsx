/**
 * The staff attendance report for one student: who they are, the period's totals, and
 * either the month's day grid or the academic year's month-by-month progress.
 */
import { DateFormats, formatDate } from '@educard/shared';
import { CalendarDays, GraduationCap, Loader2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AttendanceCalendarGrid,
  AttendanceCalendarLegend,
  YearlyProgressList,
} from '@/features/student/attendance/attendance-calendar';
import type { ReportStudent } from '../api/attendance-api';
import {
  useClassStudentAttendanceCalendar,
  useClassStudentYearlyReport,
} from '../hooks/use-attendance';
import type { ReportType } from './attendance-report-filters';

const Text = {
  STUDENT_INFO: 'Student Info',
  NAME: 'Name',
  CLASS: 'Class',
  ROLL: 'Roll No.',
  ADMISSION: 'Admission No.',
  MONTHLY: 'Monthly Report',
  YEARLY: 'Yearly Report',
  SUMMARY: 'Attendance Summary',
  PRESENT_SUFFIX: '% present',
  PRESENT: 'Present',
  ABSENT: 'Absent',
  HALF_DAYS: 'Half days',
  WORKING_DAYS: 'Working days',
  YEARLY_PROGRESS: 'Academic Year Progress',
  LOADING: 'Loading attendance data...',
  LOAD_FAILED:
    "Couldn't load this student's attendance. Check you can take attendance for the class.",
} as const;

/** Period totals for the summary bar; present/absent may carry half days as 0.5. */
interface PeriodTotals {
  percentage: number;
  present: number;
  absent: number;
  halfDays?: number;
  workingDays: number;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

function share(part: number, whole: number): string {
  return `${whole > 0 ? (part / whole) * 100 : 0}%`;
}

function StudentInfoCard({ student }: Readonly<{ student: ReportStudent }>) {
  const rows: Array<[string, string | null]> = [
    [Text.NAME, student.full_name],
    [Text.CLASS, student.class_name],
    [Text.ROLL, student.roll_number],
    [Text.ADMISSION, student.admission_number],
  ];
  return (
    <Card className="border-0 bg-white shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-xl font-bold">
          <GraduationCap className="h-6 w-6 text-emerald-600" />
          {Text.STUDENT_INFO}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex items-center gap-6">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-2xl font-bold text-emerald-700">
          {initials(student.full_name)}
        </div>
        <dl className="space-y-1 text-sm">
          {rows
            .filter(([, value]) => !!value)
            .map(([label, value]) => (
              <div key={label} className="flex gap-1">
                <dt className="font-semibold text-gray-700">{label}:</dt>
                <dd className="text-gray-800">{value}</dd>
              </div>
            ))}
        </dl>
      </CardContent>
    </Card>
  );
}

function SummaryCard({
  title,
  badge,
  totals,
}: Readonly<{ title: string; badge: string; totals: PeriodTotals }>) {
  const legend: Array<[string, string, number]> = [
    [Text.PRESENT, 'bg-green-500', totals.present],
    [Text.ABSENT, 'bg-red-500', totals.absent],
  ];
  return (
    <Card className="border-0 bg-white shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-xl font-bold">
            <CalendarDays className="h-6 w-6 text-blue-600" />
            {title}
          </CardTitle>
          {badge && (
            <Badge variant="outline" className="text-sm">
              {badge}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-1 text-sm text-gray-600">{Text.SUMMARY}</div>
        <div className="mb-2 text-base font-semibold">
          {Math.round(totals.percentage)}
          {Text.PRESENT_SUFFIX}
        </div>
        <div className="flex h-2 overflow-hidden rounded-full bg-gray-200">
          {legend.map(([label, color, value]) => (
            <div
              key={label}
              className={color}
              style={{ width: share(value, totals.workingDays) }}
            />
          ))}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-gray-600">
          {legend.map(([label, color, value]) => (
            <span key={label} className="flex items-center gap-1">
              <span className={`h-3 w-3 rounded-sm ${color}`} />
              {label} {value}
            </span>
          ))}
          {totals.halfDays !== undefined && (
            <span>
              {Text.HALF_DAYS} {totals.halfDays}
            </span>
          )}
          <span>
            {Text.WORKING_DAYS} {totals.workingDays}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

function StatusCard({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <Card>
      <CardContent className="flex items-center justify-center py-12 text-gray-500">
        {children}
      </CardContent>
    </Card>
  );
}

function ReportFrame({
  student,
  summary,
  children,
}: Readonly<{ student: ReportStudent; summary: React.ReactNode; children: React.ReactNode }>) {
  return (
    <>
      <Card className="border border-[#bfd591] shadow-sm" style={{ backgroundColor: '#C5D89D' }}>
        <CardContent className="grid grid-cols-1 gap-4 pt-6 lg:grid-cols-2">
          <StudentInfoCard student={student} />
          {summary}
        </CardContent>
      </Card>
      {children}
    </>
  );
}

/** `month` is 1-12. */
export function StudentAttendanceReport({
  classId,
  userId,
  reportType,
  year,
  month,
}: Readonly<{
  classId: string;
  userId: string;
  reportType: ReportType;
  year: number;
  month: number;
}>) {
  const isMonthly = reportType === 'monthly';
  const monthly = useClassStudentAttendanceCalendar(classId, userId, year, month, isMonthly);
  const yearly = useClassStudentYearlyReport(classId, userId, !isMonthly);
  const active = isMonthly ? monthly : yearly;

  if (active.isLoading) {
    return (
      <StatusCard>
        <Loader2 className="mr-2 h-6 w-6 animate-spin" />
        {Text.LOADING}
      </StatusCard>
    );
  }
  if (active.isError) {
    return <StatusCard>{Text.LOAD_FAILED}</StatusCard>;
  }

  if (isMonthly && monthly.data) {
    const { student, stats, days } = monthly.data;
    const monthLabel = formatDate(new Date(year, month - 1), DateFormats.LONG_MONTH_YEAR);
    return (
      <ReportFrame
        student={student}
        summary={
          <SummaryCard
            title={Text.MONTHLY}
            badge={monthLabel}
            totals={{
              percentage: stats.percentage,
              present: stats.present_days,
              absent: stats.absent_days,
              halfDays: stats.half_days,
              workingDays: stats.working_days,
            }}
          />
        }
      >
        <Card className="overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-emerald-50 to-teal-50 pb-4">
            <CardTitle className="text-lg font-semibold text-gray-700">📅 {monthLabel}</CardTitle>
            <AttendanceCalendarLegend />
          </CardHeader>
          <CardContent className="p-4">
            <AttendanceCalendarGrid isLoading={false} year={year} month={month} calendar={days} />
          </CardContent>
        </Card>
      </ReportFrame>
    );
  }

  if (!isMonthly && yearly.data) {
    const { student, total_summary: total, academic_year: academicYear } = yearly.data;
    return (
      <ReportFrame
        student={student}
        summary={
          <SummaryCard
            title={Text.YEARLY}
            badge={academicYear?.name ?? ''}
            totals={{
              percentage: total.overall_percentage,
              present: total.total_present_days,
              absent: Math.max(total.total_working_days - total.total_present_days, 0),
              workingDays: total.total_working_days,
            }}
          />
        }
      >
        <Card>
          <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50">
            <CardTitle className="text-lg font-semibold text-gray-700">
              📊 {Text.YEARLY_PROGRESS} {academicYear?.name ? `(${academicYear.name})` : ''}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <YearlyProgressList isLoading={false} yearly={yearly.data} />
          </CardContent>
        </Card>
      </ReportFrame>
    );
  }

  return null;
}
