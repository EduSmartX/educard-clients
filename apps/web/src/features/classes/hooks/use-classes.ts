/**
 * Class Query Hooks
 */

import { useQuery } from '@tanstack/react-query';
import { fetchAllPages } from '@educard/shared';
import { QueryKeys } from '@/constants';
import { fetchClasses, fetchClass } from '../api/classes-api';
import type { FetchClassesParams } from '../types';

/**
 * Every class section of the school, all pages (the API returns at most 100 per page).
 * For pickers that must offer every class; `data.data` like `useClasses`.
 */
export function useAllClasses() {
  return useQuery({
    queryKey: QueryKeys.CLASSES.LIST({ all_pages: true }),
    queryFn: () => fetchAllPages((page, page_size) => fetchClasses({ page, page_size })),
    staleTime: 30 * 1000,
  });
}

export function useClasses(params: FetchClassesParams = {}) {
  return useQuery({
    queryKey: QueryKeys.CLASSES.LIST(params),
    queryFn: () => fetchClasses(params),
    staleTime: 30 * 1000,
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
