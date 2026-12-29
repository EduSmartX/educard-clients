export const SLOT_STATUS = {
  PAST: "past",
  CURRENT: "current",
  UPCOMING: "upcoming",
} as const;

export type SlotStatus = (typeof SLOT_STATUS)[keyof typeof SLOT_STATUS];

/**
 * Determines the current status of a timetable slot based on start/end times.
 * Compares against the current time to return past, current, or upcoming.
 */
export function getSlotStatus(startTime: string, endTime: string): SlotStatus {
  const now = new Date();
  const [sh, sm] = startTime.split(":").map(Number);
  const [eh, em] = endTime.split(":").map(Number);
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const startMins = sh * 60 + sm;
  const endMins = eh * 60 + em;
  if (nowMins >= startMins && nowMins < endMins) {
    return SLOT_STATUS.CURRENT;
  }
  if (nowMins < startMins) {
    return SLOT_STATUS.UPCOMING;
  }
  return SLOT_STATUS.PAST;
}

/**
 * Get current day index (0=Mon, 1=Tue, ..., 6=Sun) from JS Date, where 0 is Sunday.
 */
export function getCurrentDayIndex(): number {
  const jsDay = new Date().getDay();
  return jsDay === 0 ? 6 : jsDay - 1;
}

/**
 * A "HH:MM" or "HH:MM:SS" slot time as "09:30 AM" (DateFormats.TIME), or "" when it is not
 * one. Formatted from the digits, never on a Date, so a daylight-saving gap on the
 * viewer's today cannot shift the hour.
 */
export function formatSlotTime(time: string | null | undefined): string {
  const match = /^(\d{2}):(\d{2})(?::\d{2})?$/.exec(time ?? "");
  if (!match) {
    return "";
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) {
    return "";
  }
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${String(hour12).padStart(2, "0")}:${match[2]} ${hours < 12 ? "AM" : "PM"}`;
}

/** School weekdays (Mon–Sat, no Sunday) */
export const SCHOOL_WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

/** Gradient colors per timetable slot type */
export const SLOT_TYPE_COLORS: Record<string, string> = {
  class: "from-emerald-400 to-green-500",
  break: "from-amber-300 to-orange-400",
  lunch: "from-pink-400 to-rose-500",
  assembly: "from-blue-400 to-indigo-500",
  lab: "from-violet-400 to-purple-500",
};
