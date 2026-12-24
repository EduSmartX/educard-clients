/**
 * State behind global search.
 *
 * - `useSearchBox`: the header box. Typing only matches the user's pages and lists the
 *   items opened recently, with no API call; Enter opens the results page.
 * - `useSearchResults`: the results page (`/search?q=…&tab=…`, plus `similar`, `from`
 *   and `to` filters), one API call per search, tab and filters (its box searches on
 *   Enter or a 300ms pause), with each result's path resolved for this role.
 *
 * Recently opened items live in memory only, per user. Sign-out and profile switch
 * reload the page, which clears them together with the React Query cache.
 */
import { useCallback, useMemo, useState, useSyncExternalStore, type ComponentType } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { LucideProps } from 'lucide-react';
import {
  isSearchable,
  isSearchDateRangeInvalid,
  isSearchUnavailable,
  noRecentResultsNotice,
  normaliseSearchQuery,
  SEARCH_GROUP_LIMIT,
  SEARCH_PAGE_LIMIT,
  SEARCH_TAB_LIMIT,
  searchPages,
  type SearchExperienceValue,
  type SearchFilters,
  type SearchPageEntry,
  type SearchResponse,
} from '@educard/shared';
import { ROUTES } from '@/constants';
import { searchQueries } from '@/lib/api/search-api';
import { resolveSearchPath } from './search-targets';

/** Every module's results, as opposed to one module's tab. */
export const ALL_TAB = 'all';

/** Query string of the results page. */
export const SearchParams = {
  QUERY: 'q',
  TAB: 'tab',
  SIMILAR: 'similar',
  DATE_FROM: 'from',
  DATE_TO: 'to',
} as const;

/** URL value of a switched-on filter. */
const PARAM_ON = '1';

/** The results page's filters, from its URL. */
export function readSearchFilters(params: URLSearchParams): SearchFilters {
  return {
    similarSpellings: params.get(SearchParams.SIMILAR) === PARAM_ON,
    dateFrom: params.get(SearchParams.DATE_FROM) ?? '',
    dateTo: params.get(SearchParams.DATE_TO) ?? '',
  };
}

/** `params` with the filters that are set. */
export function writeSearchFilters(params: URLSearchParams, filters: SearchFilters) {
  const values: [string, string | undefined][] = [
    [SearchParams.SIMILAR, filters.similarSpellings ? PARAM_ON : undefined],
    [SearchParams.DATE_FROM, filters.dateFrom],
    [SearchParams.DATE_TO, filters.dateTo],
  ];
  for (const [key, value] of values) {
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
  }
  return params;
}

const RECENT_LIMIT = 5;

/** Results page URL for a search, optionally on one module's tab. */
export function searchResultsPath(q: string, tab: string = ALL_TAB): string {
  const params = new URLSearchParams({ [SearchParams.QUERY]: normaliseSearchQuery(q) });
  if (tab !== ALL_TAB) {
    params.set(SearchParams.TAB, tab);
  }
  return `${ROUTES.SEARCH}?${params.toString()}`;
}

/** A page from the sidebar, with its icon. */
export interface SearchPageOption extends SearchPageEntry {
  icon?: ComponentType<LucideProps>;
}

export interface SearchEntryAction {
  key: string;
  label: string;
  path: string;
}

/** One selectable row: a page, a server result or a recently opened item. */
export interface SearchEntry {
  key: string;
  title: string;
  subtitle?: string;
  path: string;
  /** Result type ("student") or "page", for the row's icon. */
  type: string;
  icon?: ComponentType<LucideProps>;
  actions: SearchEntryAction[];
}

export interface SearchSection {
  key: string;
  label: string;
  hasMore: boolean;
  entries: SearchEntry[];
}

interface RecentEntry {
  title: string;
  subtitle?: string;
  path: string;
  type: string;
}

/** Recently opened items per user, for this page load only (never written to storage). */
const recentByUser = new Map<string, RecentEntry[]>();
const recentListeners = new Set<() => void>();

/** Remember an opened result for this page load (pages are always one keystroke away). */
export function rememberSearchEntry(userId: string | undefined, entry: SearchEntry) {
  if (entry.type === 'page') {
    return;
  }
  const key = userId ?? '';
  const next = [
    { title: entry.title, subtitle: entry.subtitle, path: entry.path, type: entry.type },
    ...(recentByUser.get(key) ?? []).filter((item) => item.path !== entry.path),
  ].slice(0, RECENT_LIMIT);
  recentByUser.set(key, next);
  recentListeners.forEach((listener) => listener());
}

function subscribeToRecent(listener: () => void) {
  recentListeners.add(listener);
  return () => {
    recentListeners.delete(listener);
  };
}

const NO_RECENT: RecentEntry[] = [];

/** Recent items, updated when one opens from the box or from the results page. */
function useRecentEntries(userId = ''): SearchEntry[] {
  const recent = useSyncExternalStore(
    subscribeToRecent,
    () => recentByUser.get(userId) ?? NO_RECENT
  );
  return useMemo(
    () => recent.map((entry) => ({ ...entry, key: `recent:${entry.path}`, actions: [] })),
    [recent]
  );
}

export function usePageEntries(pages: SearchPageOption[], query: string): SearchEntry[] {
  return useMemo(
    () =>
      searchPages(pages, query, SEARCH_PAGE_LIMIT).map((page) => ({
        key: `page:${page.path}`,
        title: page.label,
        subtitle: page.section,
        path: page.path,
        type: 'page',
        icon: page.icon,
        actions: [],
      })),
    [pages, query]
  );
}

interface UseSearchBoxOptions {
  userId: string | undefined;
  pages: SearchPageOption[];
}

/** The header box: pages and recent items only; records are searched on Enter. */
export function useSearchBox({ userId, pages }: UseSearchBoxOptions) {
  const [query, setQuery] = useState('');
  const pageEntries = usePageEntries(pages, query);
  const recentEntries = useRecentEntries(userId);

  const remember = useCallback(
    (entry: SearchEntry) => rememberSearchEntry(userId, entry),
    [userId]
  );
  const reset = useCallback(() => setQuery(''), []);

  return {
    query,
    setQuery,
    /** Long enough to search records: Enter opens the results page. */
    canSearch: isSearchable(query),
    pageEntries,
    recentEntries,
    remember,
    reset,
  };
}

export type SearchBoxState = ReturnType<typeof useSearchBox>;

/** The server's groups as rows with paths this role can open (others are dropped). */
function toSections(data: SearchResponse | undefined, role: string | undefined): SearchSection[] {
  if (!data) {
    return [];
  }
  return data.results
    .map((group) => ({
      key: group.module,
      label: group.label,
      hasMore: group.has_more,
      entries: group.items.flatMap((item): SearchEntry[] => {
        const path = resolveSearchPath(item.target, item, role);
        if (!path) {
          return [];
        }
        const actions = item.actions.flatMap((itemAction) => {
          const actionPath = resolveSearchPath(itemAction.target, item, role);
          return actionPath
            ? [{ key: itemAction.key, label: itemAction.label, path: actionPath }]
            : [];
        });
        return [
          {
            key: `${group.module}:${item.id}:${item.target}`,
            title: item.title,
            subtitle: item.subtitle,
            path,
            type: item.type,
            actions,
          },
        ];
      }),
    }))
    .filter((section) => section.entries.length > 0);
}

interface UseSearchResultsOptions {
  experience: SearchExperienceValue;
  userId: string | undefined;
  role: string | undefined;
  /** The submitted search, from the page URL. */
  q: string;
  tab: string;
  filters: SearchFilters;
}

/**
 * The results page: one request per submitted search, tab and filters. A From day after the
 * To day is shown as an error and not sent. While a new search or tab loads, React Query
 * keeps the previous answer on screen; its matches belong to another search, so they are
 * not shown (its tabs still are). Search switched off on the server is reported as such,
 * with no tabs and no error.
 */
export function useSearchResults({
  experience,
  userId,
  role,
  q,
  tab,
  filters,
}: UseSearchResultsOptions) {
  const text = normaliseSearchQuery(q);
  const canSearch = isSearchable(text);
  const isTab = tab !== ALL_TAB;
  const rangeInvalid = isSearchDateRangeInvalid(filters);
  const result = useQuery(
    searchQueries.search({
      experience,
      userId,
      q: text,
      modules: isTab ? tab : '',
      limit: isTab ? SEARCH_TAB_LIMIT : SEARCH_GROUP_LIMIT,
      filters: rangeInvalid ? { similarSpellings: filters.similarSpellings } : filters,
    })
  );
  const isCurrent = !!result.data && !result.isPlaceholderData;
  const sections = useMemo(
    () => (canSearch && isCurrent ? toSections(result.data, role) : []),
    [canSearch, isCurrent, result.data, role]
  );

  const unavailable = isSearchUnavailable(result.error);

  return {
    canSearch,
    unavailable,
    /** The modules this user may search, for tabs. */
    modules: unavailable ? [] : (result.data?.modules ?? []),
    sections: unavailable ? [] : sections,
    /** With no matches: which searched modules cover only recent days, or null. */
    noRecentNotice: noRecentResultsNotice(result.data),
    /** Searched within a date range (no matches then means none in those dates). */
    dated: !rangeInvalid && !!(filters.dateFrom || filters.dateTo),
    rangeInvalid,
    isLoading: canSearch && result.isFetching,
    isError: canSearch && result.isError && !unavailable,
    retry: result.refetch,
  };
}

export type SearchResultsState = ReturnType<typeof useSearchResults>;
