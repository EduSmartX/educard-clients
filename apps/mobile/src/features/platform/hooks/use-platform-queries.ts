/**
 * Read hooks for the EduCard platform console. Definitions come from @educard/shared
 * (the same keys and refresh rules as the web console); lists page in as they scroll.
 */

import {
  QueryKeys,
  STAFF_DESIGNATION_MASTER,
  type ApiListResponse,
  type ListParams,
  type PlatformQueryKey,
} from '@educard/shared';
import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from '@tanstack/react-query';

import {
  platformApi,
  platformQueries,
  platformStoreApi,
} from '../api/platform-api';

const PAGE_SIZE = 20;
const P = QueryKeys.PLATFORM;

export const usePlatformDashboard = () => useQuery(platformQueries.dashboard());

export const useOrganization = (id: string | undefined) =>
  useQuery(platformQueries.organization(id));

export const useTerritories = (enabled = true) =>
  useQuery(platformQueries.territories(enabled));

export const useActiveAgents = (enabled = true) =>
  useQuery(platformQueries.activeAgents(enabled));

export const useStaffMember = (id: string | undefined) =>
  useQuery(platformQueries.staffMember(id));

/** Active staff, for the supervisor picker. */
export const useActiveStaff = () =>
  useQuery(platformQueries.staff({ is_active: 'true', page_size: 100 }));

export const useDesignations = () =>
  useQuery(
    platformQueries.masterRecords(STAFF_DESIGNATION_MASTER, { page_size: 100 }),
  );

export const useTicketAssignees = (enabled = true) =>
  useQuery(platformQueries.ticketAssignees(enabled));

export const useFeedbackTicket = (id: string | undefined) =>
  useQuery(platformQueries.feedbackTicket(id));

export const useFeedbackSummary = (params: ListParams) =>
  useQuery(platformQueries.feedbackSummary(params));

export const useOrderTabs = () => useQuery(platformQueries.orderTabs());

export const usePlatformOrder = (id: string | undefined) =>
  useQuery(platformQueries.order(id));

/**
 * A console list paged in as it scrolls. The key extends the shared list key, so the
 * writes that refresh the web list refresh this one too.
 */
function usePlatformPages<T>(
  listKey: PlatformQueryKey,
  fetchPage: (params: ListParams) => Promise<ApiListResponse<T>>,
  params: ListParams,
  staleTime?: number,
) {
  return useInfiniteQuery({
    queryKey: [...listKey, 'pages'],
    queryFn: ({ pageParam }) =>
      fetchPage({ ...params, page: pageParam, page_size: PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: lastPage =>
      lastPage.pagination?.has_next
        ? lastPage.pagination.current_page + 1
        : undefined,
    select: data => ({
      items: data.pages.flatMap(page => page.data),
      totalCount: data.pages[0]?.pagination?.count ?? 0,
    }),
    // Keep the current list on screen while new filters load.
    placeholderData: keepPreviousData,
    staleTime,
  });
}

export const useOrganizationPages = (params: ListParams) =>
  usePlatformPages(
    P.ORGANIZATIONS(params),
    platformApi.fetchOrganizations,
    params,
  );

// Tickets are a shared work queue, so the list goes stale after 30 seconds.
export const useFeedbackPages = (params: ListParams) =>
  usePlatformPages(
    P.FEEDBACK(params),
    platformApi.fetchPlatformFeedback,
    params,
    30 * 1000,
  );

export const usePlatformOrderPages = (params: ListParams) =>
  usePlatformPages(
    P.ORDERS(params),
    platformStoreApi.fetchPlatformOrders,
    params,
  );

export const useStaffPages = (params: ListParams) =>
  usePlatformPages(P.STAFF(params), platformApi.fetchStaff, params);
