import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CalendarCheck,
  TrendingUp,
  TrendingDown,
  ChevronLeft,
  ChevronRight,
  Sun,
  Flower2,
  TreePine,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { MONTH_NAMES } from '@educard/shared';
import { PageHeader } from '@/components/common';
import { useAttendanceSummary, useAttendanceCalendar, useYearlyReport } from './hooks';
import {
  AttendanceCalendarGrid,
  AttendanceCalendarLegend,
  YearlyProgressList,
} from './attendance-calendar';

function getGrowthDisplay(growthRate: number | null | undefined) {
  const isPositive = !!growthRate && growthRate >= 0;
  return {
    icon: isPositive ? <TrendingUp className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />,
    color: isPositive ? 'from-emerald-400 to-teal-500' : 'from-orange-400 to-red-500',
    emoji: isPositive ? '🦋' : '🐛',
  };
}

function AttendanceSummaryStats({
  isLoading,
  summary,
}: Readonly<{
  isLoading: boolean;
  summary:
    | {
        current_month: { percentage: number; present_days: number; working_days: number };
        academic_year_percentage: number;
        growth_rate?: number | null;
      }
    | undefined;
}>) {
  if (isLoading) {
    return (
      <>
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </>
    );
  }
  const growth = getGrowthDisplay(summary?.growth_rate);
  return (
    <>
      <StatCard
        label="This Month"
        value={`${summary?.current_month.percentage ?? 0}%`}
        icon={<Sun className="h-5 w-5" />}
        color="from-emerald-400 to-green-500"
        emoji="🌻"
      />
      <StatCard
        label="Academic Year"
        value={`${summary?.academic_year_percentage ?? 0}%`}
        icon={<TreePine className="h-5 w-5" />}
        color="from-blue-400 to-indigo-500"
        emoji="🌳"
      />
      <StatCard
        label="Present Days"
        value={`${summary?.current_month.present_days ?? 0}/${summary?.current_month.working_days ?? 0}`}
        icon={<Flower2 className="h-5 w-5" />}
        color="from-pink-400 to-rose-500"
        emoji="🌸"
      />
      <StatCard
        label="Growth"
        value={`${(summary?.growth_rate ?? 0) > 0 ? '+' : ''}${summary?.growth_rate?.toFixed(1) ?? 0}%`}
        icon={growth.icon}
        color={growth.color}
        emoji={growth.emoji}
      />
    </>
  );
}

export default function StudentAttendancePage() {
  const today = new Date();
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth() + 1);

  const { data: summary, isLoading: summaryLoading } = useAttendanceSummary();
  const { data: calendar, isLoading: calendarLoading } = useAttendanceCalendar(calYear, calMonth);
  const { data: yearly, isLoading: yearlyLoading } = useYearlyReport();

  const goToPrevMonth = () => {
    if (calMonth === 1) {
      setCalMonth(12);
      setCalYear(calYear - 1);
    } else {
      setCalMonth(calMonth - 1);
    }
  };
  const goToNextMonth = () => {
    if (calMonth === 12) {
      setCalMonth(1);
      setCalYear(calYear + 1);
    } else {
      setCalMonth(calMonth + 1);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance"
        description="Track your daily attendance and progress 🌱"
        icon={CalendarCheck}
      />

      {/* Summary Stats */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <AttendanceSummaryStats isLoading={summaryLoading} summary={summary} />
      </motion.div>

      {/* Calendar */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Card className="overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-emerald-50 to-teal-50 pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold text-gray-700">
                📅 {MONTH_NAMES[calMonth - 1]} {calYear}
              </CardTitle>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" onClick={goToPrevMonth} className="h-8 w-8">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={goToNextMonth} className="h-8 w-8">
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <AttendanceCalendarLegend />
          </CardHeader>
          <CardContent className="p-4">
            <AttendanceCalendarGrid
              isLoading={calendarLoading}
              year={calYear}
              month={calMonth}
              calendar={calendar}
            />
          </CardContent>
        </Card>
      </motion.div>

      {/* Yearly Report */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Card>
          <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50">
            <CardTitle className="text-lg font-semibold text-gray-700">
              📊 Yearly Progress{' '}
              {yearly?.academic_year?.name ? `(${yearly.academic_year.name})` : ''}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <YearlyProgressList isLoading={yearlyLoading} yearly={yearly} />
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  color,
  emoji,
}: {
  readonly label: string;
  readonly value: string;
  readonly icon: React.ReactNode;
  readonly color: string;
  readonly emoji: string;
}) {
  return (
    <Card className="group relative overflow-hidden transition-shadow hover:shadow-lg">
      <CardContent className="relative z-10 p-4">
        <div className="flex items-center justify-between">
          <div className={`rounded-lg bg-gradient-to-br ${color} p-2 text-white shadow-md`}>
            {icon}
          </div>
          <span className="text-xl opacity-60 transition-transform group-hover:scale-125">
            {emoji}
          </span>
        </div>
        <p className="mt-3 text-2xl font-bold text-gray-800">{value}</p>
        <p className="text-xs text-gray-500">{label}</p>
      </CardContent>
      <div
        className={`absolute -right-4 -bottom-4 h-20 w-20 rounded-full bg-gradient-to-br ${color} opacity-10`}
      />
    </Card>
  );
}
