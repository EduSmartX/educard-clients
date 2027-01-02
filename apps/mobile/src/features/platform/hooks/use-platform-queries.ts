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
  type SchoolPersonResource,
  type SchoolResource,
  type SchoolResourceRows,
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

/** One teacher's or student's profile in a school. */
export const useSchoolPerson = <K extends SchoolPersonResource>(
  resource: K,
  organization: string,
  id: string,
) => useQuery(platformQueries.schoolPerson(resource, organization, id));

export const useTerritories = (enabled = true) =>
  useQuery(platformQueries.territories(enabled));

export const useActiveAgents = (enabled = true) =>
  useQuery(platformQueries.activeAgents(enabled));

export const useStaffMember = (id: string | undefined) =>
  useQuery(platformQueries.staffMember(id));

const ACTIVE_STAFF = { is_active: 'true' };

/**
 * Every active staff member (all pages), for the supervisor picker: it searches its
 * options on the phone, so someone past the first page must still be in the list.
 */
export const useActiveStaff = () =>
  useQuery({
    queryKey: QueryKeys.PLATFORM.STAFF({ ...ACTIVE_STAFF, all: 'true' }),
    queryFn: () => platformApi.fetchAllStaff(ACTIVE_STAFF),
  });

// Master data (EduCard admins): the schema of every master, with its counts.
export const useMasterTables = () => useQuery(platformQueries.masterTables());

/** One master record; no id (adding one) skips the request. */
export const useMasterRecord = (key: string, id: string | undefined) =>
  useQuery(platformQueries.masterRecord(key, id));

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

export const useOrderTabs = (params: ListParams = {}) =>
  useQuery(platformQueries.orderTabs(params));

/** The products the orders hold, for the product filter. */
export const useOrderProducts = (params: ListParams = {}) =>
  useQuery(platformQueries.orderProducts(params));

/** One class's ID cards on an order: check, approval and print steps. */
export const useOrderLine = (id: string | undefined, item: number) =>
  useQuery(platformQueries.orderLine(id, item));

/** One student's card fields (and what to fix) on an ID card line. */
export const useLineStudent = (
  id: string | undefined,
  item: number,
  student: string | null,
) => useQuery(platformQueries.lineStudent(id, item, student));

export const usePlatformOrder = (id: string | undefined) =>
  useQuery(platformQueries.order(id));

// Store catalog (view only on mobile; it is edited on the web console).
export const useCatalogMeta = () => useQuery(platformQueries.catalogMeta());

export const useCategories = () => useQuery(platformQueries.categories());

export const useProducts = (params: ListParams) =>
  useQuery(platformQueries.products(params));

export const useDesigns = (params: ListParams) =>
  useQuery(platformQueries.designs(params));

export const useDesignRequests = (params: ListParams) =>
  useQuery(platformQueries.designRequests(params));

export const useDesignRequest = (id: string | undefined) =>
  useQuery(platformQueries.designRequest(id));

/**
 * A console list paged in as it scrolls. The key extends the shared list key, so the
 * writes that refresh the web list refresh this one too. The current list stays on screen
 * while new filters load.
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

export const useReviewSummary = () => useQuery(platformQueries.reviewSummary());

export const useReviewPages = (params: ListParams) =>
  usePlatformPages(P.REVIEWS(params), platformApi.fetchPlatformReviews, params);

export const usePlatformOrderPages = (params: ListParams) =>
  usePlatformPages(
    P.ORDERS(params),
    platformStoreApi.fetchPlatformOrders,
    params,
  );

export const useStaffPages = (params: ListParams) =>
  usePlatformPages(P.STAFF(params), platformApi.fetchStaff, params);

/** One master's records, under the shared key so saving a record refreshes them. */
export const useMasterRecordPages = (key: string, params: ListParams) =>
  usePlatformPages(
    P.MASTER_RECORDS(key, params),
    page => platformApi.fetchMasterRecords(key, page),
    params,
  );

/** One school's teachers, classes, subjects or students (contacts arrive masked). */
export function useSchoolDataPages<K extends SchoolResource>(
  resource: K,
  params: ListParams,
) {
  return usePlatformPages(
    P.SCHOOL_DATA(resource, params),
    page => platformApi.fetchSchoolData<SchoolResourceRows[K]>(resource, page),
    params,
  );
}
