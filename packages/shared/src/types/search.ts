/**
 * Global search response, as returned by `/school/search/` and `/platform/search/`.
 */

import type {
  SearchExperienceValue,
  SearchTargetValue,
} from "../constants/search-constants";

/** A quick action on a result, e.g. a student's "Attendance". */
export interface SearchAction {
  key: string;
  label: string;
  target: SearchTargetValue;
}

/** One result: `target` opens `id`; `params` carries extra ids for filtered screens. */
export interface SearchItem {
  id: string;
  type: string;
  title: string;
  subtitle: string;
  image: string | null;
  target: SearchTargetValue;
  actions: SearchAction[];
  params: Record<string, string>;
}

/** One module's results; `has_more` replaces a count. */
export interface SearchGroup {
  module: string;
  label: string;
  has_more: boolean;
  items: SearchItem[];
}

export interface SearchResponse {
  query: string;
  /** Modules this user may search, for tabs. */
  modules: string[];
  results: SearchGroup[];
  /** Dated modules (homework, complaints...) search only the last this-many days. */
  recent_days?: number;
  /** The searched modules that cover only the last `recent_days` days. */
  recent_modules?: string[];
}

export interface SearchParams {
  q: string;
  /** Comma-separated modules to search (all allowed when empty). */
  modules?: string;
  /** One module, for "show more" paging. */
  module?: string;
  limit?: number;
  offset?: number;
  /** Skip the server's cached answer (sent on a search's first run since page load). */
  refresh?: boolean;
  /** Also find names spelt slightly differently. */
  similar_spellings?: boolean;
  /** Records created or updated from / until this day (YYYY-MM-DD). */
  date_from?: string;
  date_to?: string;
}

/**
 * The user's search filters. Off and empty by default: each module then searches as
 * usual (dated modules only their recent days). Dates are YYYY-MM-DD.
 */
export interface SearchFilters {
  similarSpellings?: boolean;
  dateFrom?: string;
  dateTo?: string;
}

/** A page or action from the user's menu, matched on the device. */
export interface SearchPageEntry {
  id: string;
  label: string;
  /** Section the entry sits under in the menu, e.g. "Fee Management". */
  section?: string;
  /** Extra words that should find it ("payments" for "Fee Payments"). */
  keywords?: readonly string[];
  /** Where it opens: a web path or a mobile screen name. */
  path: string;
}

export interface SearchQueryOptions {
  experience: SearchExperienceValue;
  /** Part of the cache key, so one user's results never show for another. */
  userId: string | number | undefined;
  q: string;
  modules?: string;
  /** Results per group; more when one module's tab is open. */
  limit?: number;
  filters?: SearchFilters;
}
