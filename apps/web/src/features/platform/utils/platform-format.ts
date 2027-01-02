/**
 * Display helpers for the platform console. The rules live in @educard/shared (the
 * mobile app uses the same ones); the store formatters are the web store's.
 */
export {
  countOf,
  formatDate,
  formatDateTime,
  formatMonth,
  formatNumber,
  formatRelative,
  humanize,
  percentOf,
  plural,
  studentsVsDeclared,
  territoryOptions,
} from '@educard/shared';

export { formatCurrency, qrSvgDataUri } from '@/features/store/utils/store-format';

/** "classes" → "Classes". */
export const capitalize = (label: string) => label.charAt(0).toUpperCase() + label.slice(1);
