/**
 * useScreenFilters - Persists filter/search/pagination state per screen.
 *
 * Uses Zustand to keep filter state in memory so that navigating back to a
 * list screen restores the exact filters, search query, page, and scroll
 * position the user had before drilling into a detail view.
 *
 * Usage:
 *   const { filters, search, setFilter, setSearch, resetFilters } =
 *     useScreenFilters('LeaveApprovals', {
 *       status: 'pending',
 *       dateFrom: '',
 *       dateTo: '',
 *     });
 */

import { useCallback, useMemo } from 'react';

import { useFilterStore } from '@/hooks/screen-filter-store';
import { useAuthStore } from '@/lib/auth-store';

// ── Types ───────────────────────────────────────────────────────────────────────

interface UseScreenFiltersReturn<TDefaults extends Record<string, unknown>> {
  /** Current filter values */
  filters: TDefaults;
  /** Current search query */
  search: string;
  /** Current page number */
  page: number;
  /** Current page size */
  pageSize: number;
  /** Saved scroll offset */
  scrollY: number;
  /** Set a single filter value. Resets page to 1. */
  setFilter: <K extends keyof TDefaults>(key: K, value: TDefaults[K]) => void;
  /** Set multiple filter values at once (merged). Resets page to 1. */
  setFilters: (updates: Partial<TDefaults>) => void;
  /** Replace the entire filter object (e.g. from a filter modal). Resets page to 1. */
  setAllFilters: (filters: TDefaults) => void;
  /** Set search query. Resets page to 1. */
  setSearch: (query: string) => void;
  /** Set the current page */
  setPage: (page: number) => void;
  /** Set the page size. Resets page to 1. */
  setPageSize: (size: number) => void;
  /** Save the scroll position */
  setScrollY: (y: number) => void;
  /** Reset all filters, search, and pagination to defaults */
  resetFilters: () => void;
}

// ── Hook ────────────────────────────────────────────────────────────────────────

/**
 * Reads only this screen's slice, so other screens' filters and scroll positions do not
 * re-render it. Store actions never change, so the returned callbacks stay stable.
 */
export function useScreenFilters<TDefaults extends Record<string, unknown>>(
  screenKey: string,
  defaults: TDefaults,
  options?: { defaultPageSize?: number },
): UseScreenFiltersReturn<TDefaults> {
  const currentUserId = useAuthStore(s => s.user?.public_id ?? 'guest');
  const scopedScreenKey = `${currentUserId}:${screenKey}`;
  const screenState = useFilterStore(state => state.screens[scopedScreenKey]);
  const { setScreenState, replaceScreenFilters, clearScreen } =
    useFilterStore.getState();
  const defaultPageSize = options?.defaultPageSize ?? 20;

  // Merge stored filters over defaults (stored values take precedence). Spreading
  // both keeps dynamic filter keys (e.g. filter-modal screens with empty defaults).
  const filters = useMemo(
    () => ({ ...defaults, ...screenState?.filters }) as TDefaults,
    [defaults, screenState?.filters],
  );

  const search = screenState?.search ?? '';
  const page = screenState?.page ?? 1;
  const pageSize = screenState?.pageSize ?? defaultPageSize;
  const scrollY = screenState?.scrollY ?? 0;

  const setFilter = useCallback(
    <K extends keyof TDefaults>(key: K, value: TDefaults[K]) => {
      setScreenState(scopedScreenKey, {
        filters: { [key as string]: value },
        page: 1,
      });
    },
    [setScreenState, scopedScreenKey],
  );

  const setFilters = useCallback(
    (updates: Partial<TDefaults>) => {
      setScreenState(scopedScreenKey, {
        filters: updates as Record<string, unknown>,
        page: 1,
      });
    },
    [setScreenState, scopedScreenKey],
  );

  const setAllFilters = useCallback(
    (newFilters: TDefaults) => {
      replaceScreenFilters(scopedScreenKey, newFilters);
    },
    [replaceScreenFilters, scopedScreenKey],
  );

  const setSearch = useCallback(
    (query: string) => {
      setScreenState(scopedScreenKey, { search: query, page: 1 });
    },
    [setScreenState, scopedScreenKey],
  );

  const setPage = useCallback(
    (newPage: number) => {
      setScreenState(scopedScreenKey, { page: newPage });
    },
    [setScreenState, scopedScreenKey],
  );

  const setPageSize = useCallback(
    (size: number) => {
      setScreenState(scopedScreenKey, { pageSize: size, page: 1 });
    },
    [setScreenState, scopedScreenKey],
  );

  const setScrollY = useCallback(
    (y: number) => {
      setScreenState(scopedScreenKey, { scrollY: y });
    },
    [setScreenState, scopedScreenKey],
  );

  const resetFilters = useCallback(() => {
    clearScreen(scopedScreenKey);
  }, [clearScreen, scopedScreenKey]);

  return {
    filters,
    search,
    page,
    pageSize,
    scrollY,
    setFilter,
    setFilters,
    setAllFilters,
    setSearch,
    setPage,
    setPageSize,
    setScrollY,
    resetFilters,
  };
}
