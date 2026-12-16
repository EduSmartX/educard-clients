/**
 * Date display formats for web and mobile, in date-fns tokens. They mirror the backend's
 * `DateFormats`, so a date reads the same in the apps, emails and SMS. Pass them to
 * `formatDate` (or a date picker's `dateFormat`); never write a format string inline.
 */
export const DateFormats = {
  /** 2026-03-05 — API payloads, query params and cache keys. */
  YYYY_MM_DD: "yyyy-MM-dd",
  /** 2026-03 */
  YYYY_MM: "yyyy-MM",
  /** 05/03/2026 */
  DD_MM_YYYY: "dd/MM/yyyy",
  /** 5 — calendar cells. */
  DAY: "d",
  /** Thu */
  WEEKDAY_SHORT: "EEE",
  /** Thursday */
  WEEKDAY: "EEEE",
  /** Mar */
  MONTH_SHORT: "MMM",
  /** 05 Mar */
  DAY_MONTH: "dd MMM",
  /** Mar 05 */
  MONTH_DAY: "MMM dd",
  /** Thu, 05 Mar */
  WEEKDAY_DAY_MONTH: "EEE, dd MMM",
  /** Mar 2026 */
  MONTH_YEAR: "MMM yyyy",
  /** March 2026 */
  LONG_MONTH_YEAR: "MMMM yyyy",
  /** 05 Mar 2026 — the default. */
  SHORT: "dd MMM yyyy",
  /** Mar 05, 2026 */
  MEDIUM: "MMM dd, yyyy",
  /** March 05, 2026 */
  LONG: "MMMM dd, yyyy",
  /** Thu, 05 Mar 2026 */
  WEEKDAY_SHORT_DATE: "EEE, dd MMM yyyy",
  /** Thursday, 05 March 2026 */
  FULL: "EEEE, dd MMMM yyyy",
  /** 03:30 PM */
  TIME: "hh:mm a",
  /** 15:30 */
  TIME_24: "HH:mm",
  /** 05 Mar, 03:30 PM */
  DAY_MONTH_TIME: "dd MMM, hh:mm a",
  /** 05 Mar 2026, 03:30 PM */
  SHORT_DATETIME: "dd MMM yyyy, hh:mm a",
  /** Mar 05, 2026 03:30 PM */
  MEDIUM_DATETIME: "MMM dd, yyyy hh:mm a",
  /** March 05, 2026 at 03:30 PM */
  LONG_DATETIME: "MMMM dd, yyyy 'at' hh:mm a",
} as const;

export type DateFormat = (typeof DateFormats)[keyof typeof DateFormats];
