/**
 * Time grouping and short times for the notification inbox: Today / Yesterday / This
 * week / Older, and "now", "5m", "3h", then the clock time, the weekday or the date.
 */

import { NOTIFICATION_GROUP_LABELS } from "../constants/notification-constants";
import type { NotificationItem } from "../types/notification";

export type NotificationGroupKey = keyof typeof NOTIFICATION_GROUP_LABELS;

export interface NotificationGroup {
  key: NotificationGroupKey;
  label: string;
  items: NotificationItem[];
}

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function startOfDay(date: Date): number {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).getTime();
}

export function notificationGroupKey(
  createdAt: string,
  now: Date = new Date(),
): NotificationGroupKey {
  const days = Math.floor(
    (startOfDay(now) - startOfDay(new Date(createdAt))) / DAY_MS,
  );
  if (days <= 0) {
    return "today";
  }
  if (days === 1) {
    return "yesterday";
  }
  if (days < 7) {
    return "week";
  }
  return "older";
}

/** Groups in display order; items keep their order (newest first from the API). */
export function groupNotifications(
  items: NotificationItem[],
  now: Date = new Date(),
): NotificationGroup[] {
  const order: NotificationGroupKey[] = ["today", "yesterday", "week", "older"];
  const buckets = new Map<NotificationGroupKey, NotificationItem[]>();
  for (const item of items) {
    const key = notificationGroupKey(item.created_at, now);
    buckets.set(key, [...(buckets.get(key) ?? []), item]);
  }
  return order
    .filter((key) => buckets.has(key))
    .map((key) => ({
      key,
      label: NOTIFICATION_GROUP_LABELS[key],
      items: buckets.get(key) ?? [],
    }));
}

function clockTime(date: Date): string {
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const suffix = hours >= 12 ? "PM" : "AM";
  return `${hours % 12 || 12}:${minutes} ${suffix}`;
}

export function notificationTime(
  createdAt: string,
  now: Date = new Date(),
): string {
  const date = new Date(createdAt);
  const group = notificationGroupKey(createdAt, now);
  if (group === "today") {
    const minutes = Math.max(
      0,
      Math.floor((now.getTime() - date.getTime()) / 60_000),
    );
    if (minutes < 1) {
      return "now";
    }
    if (minutes < 60) {
      return `${minutes}m`;
    }
    return `${Math.floor(minutes / 60)}h`;
  }
  if (group === "yesterday") {
    return clockTime(date);
  }
  if (group === "week") {
    return WEEKDAYS[date.getDay()];
  }
  const sameYear = date.getFullYear() === now.getFullYear();
  return `${date.getDate()} ${MONTHS[date.getMonth()]}${sameYear ? "" : ` ${date.getFullYear()}`}`;
}

/** Words for screen readers, e.g. "5 minutes ago". */
export function notificationTimeLabel(
  createdAt: string,
  now: Date = new Date(),
): string {
  const short = notificationTime(createdAt, now);
  if (short === "now") {
    return "just now";
  }
  const match = /^(\d+)([mh])$/.exec(short);
  if (match) {
    const value = Number(match[1]);
    const unit = match[2] === "m" ? "minute" : "hour";
    return `${value} ${unit}${value === 1 ? "" : "s"} ago`;
  }
  return short;
}

/** The push data's `extra` JSON, or an empty object. */
export function parseNotificationExtra(
  extra?: string,
): Record<string, unknown> {
  if (!extra) {
    return {};
  }
  try {
    const value: unknown = JSON.parse(extra);
    return value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}
