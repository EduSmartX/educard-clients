/**
 * Search, filters and paging for console lists:
 * - useListFilters: list pages, kept in the URL so a reload or Back keeps them.
 * - useLocalList: tables inside a page (a school's teachers, a master's records).
 */
import { useMemo, useState } from 'react';
import { useFilterParams } from '@/hooks/use-filter-params';
import type { ListParams } from '../api';

const DEFAULT_PAGE_SIZE = 25;

export function useListFilters<T extends Record<string, string>>(
  defaults: T,
  pageSize = DEFAULT_PAGE_SIZE
) {
  const state = useFilterParams<T>(defaults, { defaultPageSize: pageSize });
  const { filters, search, page, setFilters, setSearch } = state;

  const params: ListParams = useMemo(
    () => ({ ...filters, search, page, page_size: state.pageSize }),
    [filters, search, page, state.pageSize]
  );

  return {
    ...state,
    params,
    /** For SearchField, which waits until typing stops (or Enter). */
    onSearch: setSearch,
    /**
     * Stat cards as quick filters: set `key` to `value` and clear the other `group` keys,
     * or clear it when it is already set (clicking the active card again).
     */
    toggleFilter: (key: keyof T & string, value: string, group: (keyof T & string)[] = [key]) =>
      setFilters(
        Object.fromEntries(
          group.map((name) => [name, name === key && filters[key] !== value ? value : ''])
        ) as Partial<T>
      ),
    /** Clear a set of filters ("Clear these filters" in the Filters pop-over). */
    clearFilters: (keys: readonly (keyof T & string)[]) =>
      setFilters(Object.fromEntries(keys.map((name) => [name, ''])) as Partial<T>),
    /** How many of these filters are set (shown on the Filters button). */
    countSet: (keys: readonly (keyof T & string)[]) => keys.filter((name) => filters[name]).length,
  };
}

/** Search + paging held in component state; a new search or page size goes back to page 1. */
export function useLocalList(pageSize = DEFAULT_PAGE_SIZE) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(pageSize);

  return {
    search,
    page,
    pageSize: size,
    params: { search, page, page_size: size },
    /** For SearchField, which waits until typing stops (or Enter). */
    onSearch: (value: string) => {
      setSearch(value);
      setPage(1);
    },
    setPage,
    setPageSize: (next: number) => {
      setSize(next);
      setPage(1);
    },
    /** Back to page 1 after a filter outside the list changes. */
    resetPage: () => setPage(1),
  };
}
