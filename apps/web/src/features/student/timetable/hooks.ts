import { useQueries } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/constants';
import { addDays } from 'date-fns';
import { toApiDate } from '@educard/shared';
import { getTimetableForDate } from './api';

export function useTimetableForWeek(weekMonday: Date) {
  const dates = Array.from({ length: 6 }, (_, i) => toApiDate(addDays(weekMonday, i)));

  const results = useQueries({
    queries: dates.map((dateStr) => ({
      queryKey: QUERY_KEYS.studentPortal.timetable(dateStr),
      queryFn: () => getTimetableForDate(dateStr),
      staleTime: 5 * 60 * 1000,
    })),
  });

  return { results, dates };
}
