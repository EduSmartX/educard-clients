import { addDays, isWeekend } from 'date-fns';

/** Today, or the next weekday when today is a weekend. */
export function todayOrNextWorkingDay(): Date {
  let date = new Date();
  while (isWeekend(date)) {
    date = addDays(date, 1);
  }
  return date;
}

/** Homework is due at 5 PM on the day after it is assigned. */
export function defaultDueDateTime(assignedDate: Date): Date {
  const dueDate = addDays(assignedDate, 1);
  dueDate.setHours(17, 0, 0, 0);
  return dueDate;
}
