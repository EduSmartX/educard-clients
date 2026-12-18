/**
 * Class Query Hooks
 */

import { useQuery } from '@tanstack/react-query';
import { fetchAllPages } from '@educard/shared';
import { QueryKeys } from '@/constants';
import { fetchClasses, fetchClass } from '../api/classes-api';
import type { FetchClassesParams } from '../types';

/*
 * Class lists feed the class dropdowns on most pages and change rarely; every class and
 * student mutation invalidates them, so they keep the client's 5-minute default instead
 * of refetching on each page visit.
 */

/**
 * Every class section of the school, all pages (the API returns at most 100 per page).
 * For pickers that must offer every class; `data.data` like `useClasses`.
 */
export function useAllClasses() {
  return useQuery({
    queryKey: QueryKeys.CLASSES.LIST({ all_pages: true }),
    queryFn: () => fetchAllPages((page, page_size) => fetchClasses({ page, page_size })),
  });
}

export function useClasses(params: FetchClassesParams = {}) {
  return useQuery({
    queryKey: QueryKeys.CLASSES.LIST(params),
    queryFn: () => fetchClasses(params),
  });
}

export function useClass(publicId: string | undefined, isDeleted = false) {
  return useQuery({
    queryKey: QueryKeys.CLASSES.DETAIL(publicId ?? ''),
    queryFn: () => fetchClass(publicId!, isDeleted),
    enabled: !!publicId,
    staleTime: 0,
  });
}
