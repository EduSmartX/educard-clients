/**
 * Shared React Query definition for global search. Web and mobile pass it to their
 * own `useQuery` (the shared package never imports React Query itself):
 *
 * ```
 * const searchQueries = createSearchQueries(searchApi);
 * const { data } = useQuery(searchQueries.search({ experience, userId, q: debounced }));
 * ```
 *
 * The query runs from SEARCH_MIN_LENGTH characters, keys on the user so results never
 * cross accounts, and hands the request React Query's abort signal so a newer query
 * cancels the one still in flight.
 */

import { QueryKeys } from "../../constants/query-keys";
import {
  SEARCH_GROUP_LIMIT,
  SEARCH_MAX_LENGTH,
  SEARCH_MIN_LENGTH,
  SEARCH_STALE_MS,
  SEARCH_UNAVAILABLE_STATUS,
} from "../../constants/search-constants";
import type { SearchApi } from "../../api/search";
import type {
  SearchFilters,
  SearchParams,
  SearchQueryOptions,
  SearchResponse,
} from "../../types/search";

/** Collapse spaces and trim, as the server does, so equal queries share a cache entry. */
export function normaliseSearchQuery(q: string): string {
  return q.replace(/\s+/g, " ").trim().slice(0, SEARCH_MAX_LENGTH);
}

/** Whether a query is long enough to send to the server. */
export function isSearchable(q: string): boolean {
  return normaliseSearchQuery(q).length >= SEARCH_MIN_LENGTH;
}

/** The filters as request params, set ones only (also the cache key's filter part). */
export function searchFilterParams({
  similarSpellings,
  dateFrom,
  dateTo,
}: SearchFilters): Pick<
  SearchParams,
  "similar_spellings" | "date_from" | "date_to"
> {
  return {
    ...(similarSpellings ? { similar_spellings: true } : {}),
    ...(dateFrom ? { date_from: dateFrom } : {}),
    ...(dateTo ? { date_to: dateTo } : {}),
  };
}

/** How many filters are set (similar spellings, a date range), for a filter badge. */
export function countSearchFilters({
  similarSpellings,
  dateFrom,
  dateTo,
}: SearchFilters): number {
  return Number(!!similarSpellings) + Number(!!(dateFrom || dateTo));
}

/** Whether a "from" day comes after the "to" day (the server rejects that). */
export function isSearchDateRangeInvalid({
  dateFrom,
  dateTo,
}: SearchFilters): boolean {
  return !!dateFrom && !!dateTo && dateFrom > dateTo;
}

/**
 * Searches already run since this page load (web) or app launch (mobile). The server
 * answers a repeat of the same search from its cache for 15 minutes; the first run of
 * each search after a reload asks for fresh results instead, so reloading shows the
 * latest records. Module state, so a reload clears it.
 */
const searchedSinceLoad = new Set<string>();

/**
 * Run a search, asking for fresh results until this search has once come back since
 * the page loaded or the app launched. Counted on success only: a request cancelled
 * on the way (a newer search, or React's dev double mount) keeps the next one fresh.
 */
async function runSearch(
  key: readonly unknown[],
  request: (refresh: boolean) => Promise<SearchResponse>,
): Promise<SearchResponse> {
  const id = JSON.stringify(key);
  const response = await request(!searchedSinceLoad.has(id));
  searchedSinceLoad.add(id);
  return response;
}

/**
 * Whether the search request failed because search is switched off on the server.
 * Apps then hide record search (no error, no tabs) and keep page search.
 */
export function isSearchUnavailable(error: unknown): boolean {
  const status = (error as { response?: { status?: number } } | null)?.response
    ?.status;
  return status === SEARCH_UNAVAILABLE_STATUS;
}

/** Search query options; the last results stay on screen while the next query loads. */
export function createSearchQueries(api: SearchApi) {
  return {
    search: ({
      experience,
      userId,
      q,
      modules = "",
      limit = SEARCH_GROUP_LIMIT,
      filters = {},
    }: SearchQueryOptions) => {
      const text = normaliseSearchQuery(q);
      const filterParams = searchFilterParams(filters);
      const queryKey = QueryKeys.SEARCH.QUERY(
        experience,
        userId ?? "",
        text,
        modules,
        limit,
        filterParams,
      );
      return {
        queryKey,
        queryFn: ({
          signal,
        }: {
          signal?: AbortSignal;
        }): Promise<SearchResponse> =>
          runSearch(queryKey, (refresh) =>
            api.search(
              experience,
              { q: text, modules, limit, refresh, ...filterParams },
              signal,
            ),
          ),
        enabled: !!userId && text.length >= SEARCH_MIN_LENGTH,
        staleTime: SEARCH_STALE_MS,
        placeholderData: (previous: SearchResponse | undefined) => previous,
        retry: false,
      };
    },
  };
}

export type SearchQueries = ReturnType<typeof createSearchQueries>;
