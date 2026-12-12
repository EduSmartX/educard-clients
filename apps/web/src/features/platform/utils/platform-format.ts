/**
 * Display helpers for the platform console.
 */
import type { PlatformTerritory } from '@educard/shared';

export { formatCurrency, formatDate, qrSvgDataUri } from '@/features/store/utils/store-format';

/** "category" → "categories", "value type" → "value types". */
export function plural(label: string) {
  return /[^aeiou]y$/i.test(label) ? `${label.slice(0, -1)}ies` : `${label}s`;
}

/** 1 → "1 school", 1200 → "1,200 schools". */
export function countOf(count: number, label: string) {
  const noun = count === 1 ? label : plural(label);
  return `${formatNumber(count)} ${noun}`;
}

/** "classes" → "Classes". */
export const capitalize = (label: string) => label.charAt(0).toUpperCase() + label.slice(1);

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) {
    return '—';
  }
  return new Intl.NumberFormat('en-IN').format(value);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }
  return new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const RELATIVE_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
];

/** "3 days ago", "in 2 hours", or "just now". */
export function formatRelative(value: string | null | undefined): string {
  if (!value) {
    return 'Never';
  }
  const seconds = (new Date(value).getTime() - Date.now()) / 1000;
  const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  for (const [unit, size] of RELATIVE_UNITS) {
    if (Math.abs(seconds) >= size) {
      return formatter.format(Math.round(seconds / size), unit);
    }
  }
  return 'just now';
}

/** "Mar 2026" from "2026-03-01". */
export function formatMonth(value: string): string {
  return new Date(value).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

/** Territory master rows as filter options (value = public id). */
export function territoryOptions(territories: PlatformTerritory[]) {
  return territories.map((territory) => ({ value: territory.public_id, label: territory.name }));
}

/** Title-case a backend code such as "state_board" → "State Board". */
export function humanize(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }
  return value
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
