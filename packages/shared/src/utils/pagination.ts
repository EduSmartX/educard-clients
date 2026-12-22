/**
 * Pagination helpers shared by web and mobile.
 */

import type { PaginationMeta } from "../types/common";

/** The backend's largest page (StandardResultsSetPagination.max_page_size). */
const API_MAX_PAGE_SIZE = 100;

/** Stop after this many pages, so a bad `has_next` can never loop forever. */
const MAX_PAGES = 100;

interface Page<T> {
  data: T[];
  pagination: PaginationMeta;
}

/**
 * Every row of a paginated list, page by page.
 *
 * The backend caps `page_size` at 100, so a bigger `page_size` still returns only the
 * first 100 rows. Use this where the whole list is needed (every class in a picker,
 * every student of a class), not for screens that page as the user scrolls.
 */
export async function fetchAllPages<T>(
  fetchPage: (page: number, pageSize: number) => Promise<Page<T>>,
  pageSize: number = API_MAX_PAGE_SIZE,
): Promise<{ data: T[]; count: number }> {
  const data: T[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const response = await fetchPage(page, pageSize);
    data.push(...response.data);
    if (!response.pagination.has_next) {
      return { data, count: response.pagination.count };
    }
  }
  // Still more after the bound: fail (the query shows an error) rather than hand back a
  // list that silently misses rows.
  throw new Error(
    `The list has more than ${MAX_PAGES * pageSize} rows; it cannot be loaded in full.`,
  );
}

/**
 * Fetch one page, or the whole list when `params.page_size` is above the backend's 100.
 *
 * Screens that ask for 200 or 500 rows treat the reply as the full list, but the backend
 * returns at most 100 with no error. Wrapping a list API call in this loads every page in
 * that case and returns them as one page of the same shape (has_next false, count kept),
 * so those screens see every row without changing. Page sizes up to 100 are unchanged.
 */
export async function withWholeList<
  P extends { page?: number; page_size?: number },
  R extends Page<unknown>,
>(params: P, fetchPage: (params: P) => Promise<R>): Promise<R> {
  if ((params.page_size ?? 0) <= API_MAX_PAGE_SIZE) {
    return fetchPage(params);
  }
  let first: R | undefined;
  const { data } = await fetchAllPages(async (page, page_size) => {
    const response = await fetchPage({ ...params, page, page_size });
    first ??= response;
    return response;
  });
  return {
    ...(first as R),
    data,
    pagination: {
      ...(first as R).pagination,
      current_page: 1,
      page_size: data.length,
      total_pages: 1,
      has_next: false,
      has_previous: false,
      next_page: null,
      previous_page: null,
    },
  };
}
