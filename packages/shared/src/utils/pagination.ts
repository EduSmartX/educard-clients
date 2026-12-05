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
