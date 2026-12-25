/**
 * The empty-state line for a search whose dated modules (homework, complaints,
 * announcements) cover only the last few days.
 */

import {
  SEARCH_MODULE_LABELS,
  SearchText,
} from "../constants/search-constants";
import type { SearchResponse } from "../types/search";

/** "No matches in the last 15 days for Homework, Leave requests." or null when none apply. */
export function noRecentResultsNotice(
  response: SearchResponse | undefined,
): string | null {
  const days = response?.recent_days;
  const modules = response?.recent_modules ?? [];
  if (!days || modules.length === 0) {
    return null;
  }
  const labels = modules
    .map((module) => SEARCH_MODULE_LABELS[module] ?? module)
    .join(", ");
  return SearchText.NO_RECENT_RESULTS.replace("{days}", String(days)).replace(
    "{modules}",
    labels,
  );
}
