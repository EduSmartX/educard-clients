/**
 * URL-synced filters + search + paging for every console list page, plus the
 * handlers ResourceFilter expects and the query params the API takes.
 */
import { useMemo } from 'react';
import { withClearedKeys } from '@/components/filters/filter-utils';
import { useFilterParams } from '@/hooks/use-filter-params';
import type { ListParams } from '../api';

const DEFAULT_PAGE_SIZE = 25;

export function useListFilters(defaults: Record<string, string>, pageSize = DEFAULT_PAGE_SIZE) {
  const state = useFilterParams<Record<string, string>>(defaults, {
    defaultPageSize: pageSize,
  });
  const { filters, search, page, setFilters, setSearch } = state;

  const params: ListParams = useMemo(
    () => ({ ...filters, search, page, page_size: state.pageSize }),
    [filters, search, page, state.pageSize]
  );

  return {
    ...state,
    params,
    /** ResourceFilter's onFilter: `search` goes to the search param, the rest to filters. */
    handleFilter: (applied: Record<string, string>) => {
      const { search: query = '', ...rest } = applied;
      setFilters(withClearedKeys(filters, rest));
      setSearch(query);
    },
    handleReset: () => {
      setFilters(Object.fromEntries(Object.keys(filters).map((key) => [key, ''])));
      setSearch('');
    },
    /** Current values to show in ResourceFilter after a reload. */
    defaultValues: { ...filters, search },
  };
}
