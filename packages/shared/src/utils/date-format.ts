/**
 * The one date formatter for web and mobile (no locale or Intl dependency, so Hermes and
 * browsers print the same text). Use it with a `DateFormats` constant.
 */

import { DateFormats, type DateFormat } from "../constants/date-formats";

export type DateInput = Date | string | number | null | undefined;

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

/** "2026-03-05" is a calendar day: read it as local midnight, not UTC. */
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
/** "14:30" or "14:30:00": a time of day, placed on today. */
const TIME_ONLY = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;
/** A quoted literal ('at') or a date-fns token. */
const TOKENS = /'[^']*'|yyyy|yy|MMMM|MMM|MM|M|dd|d|EEEE|EEE|HH|H|hh|h|mm|ss|a/g;

const pad = (value: number) => String(value).padStart(2, "0");
const monthName = (date: Date) => MONTHS[date.getMonth()] ?? "";
const weekdayName = (date: Date) => WEEKDAYS[date.getDay()] ?? "";
const hour12 = (date: Date) => date.getHours() % 12 || 12;

const TOKEN_VALUES: Record<string, (date: Date) => string> = {
  yyyy: (date) => String(date.getFullYear()),
  yy: (date) => String(date.getFullYear()).slice(-2),
  MMMM: monthName,
  MMM: (date) => monthName(date).slice(0, 3),
  MM: (date) => pad(date.getMonth() + 1),
  M: (date) => String(date.getMonth() + 1),
  dd: (date) => pad(date.getDate()),
  d: (date) => String(date.getDate()),
  EEEE: weekdayName,
  EEE: (date) => weekdayName(date).slice(0, 3),
  HH: (date) => pad(date.getHours()),
  H: (date) => String(date.getHours()),
  hh: (date) => pad(hour12(date)),
  h: (date) => String(hour12(date)),
  mm: (date) => pad(date.getMinutes()),
  ss: (date) => pad(date.getSeconds()),
  a: (date) => (date.getHours() < 12 ? "AM" : "PM"),
};

function parseString(value: string): Date {
  const day = DATE_ONLY.exec(value);
  if (day) {
    return new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3]));
  }
  const time = TIME_ONLY.exec(value);
  if (time) {
    const today = new Date();
    today.setHours(Number(time[1]), Number(time[2]), Number(time[3] ?? 0), 0);
    return today;
  }
  return new Date(value);
}

/** A Date from an API value, a timestamp or a Date; null when empty or invalid. */
export function parseDate(value: DateInput): Date | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const date = toDateObject(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toDateObject(value: Date | string | number): Date {
  if (value instanceof Date) {
    return value;
  }
  if (typeof value === "string") {
    return parseString(value);
  }
  return new Date(value);
}

/** `value` as display text in `pattern`; `fallback` when it is empty or invalid. */
export function formatDate(
  value: DateInput,
  pattern: DateFormat = DateFormats.SHORT,
  fallback: string = "",
): string {
  const date = parseDate(value);
  if (!date) {
    return fallback;
  }
  return pattern.replace(TOKENS, (part) =>
    part.startsWith("'")
      ? part.slice(1, -1)
      : (TOKEN_VALUES[part]?.(date) ?? part),
  );
}

/** "2026-03-05" in local time, for API payloads and query params ("" when empty). */
export function toApiDate(value: DateInput): string {
  return formatDate(value, DateFormats.YYYY_MM_DD);
}
