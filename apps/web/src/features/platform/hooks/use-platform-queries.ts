/**
 * Read hooks for the EduCard platform console (schools, staff, masters, complaints and
 * the store). Keys, refresh rules and requests come from @educard/shared, the same as
 * the mobile app.
 */
import { useQuery } from '@tanstack/react-query';
import {
  createPlatformQueries,
  type ListParams,
  type SchoolPersonResource,
  type SchoolResource,
} from '@educard/shared';
import { platformApi, platformStoreApi } from '../api';

export const platformQueries = createPlatformQueries(platformApi, platformStoreApi);

export const usePlatformDashboard = () => useQuery(platformQueries.dashboard());

export const useOrganizations = (params: ListParams) =>
  useQuery(platformQueries.organizations(params));

export const useOrganization = (id: string | undefined) =>
  useQuery(platformQueries.organization(id));

export const useLocations = () => useQuery(platformQueries.locations());

/** The territory master, for pickers and filters. */
export const useTerritories = (enabled = true) => useQuery(platformQueries.territories(enabled));

export function useSchoolData<T>(resource: SchoolResource, params: ListParams, enabled = true) {
  return useQuery(platformQueries.schoolData<T>(resource, params, enabled));
}

/** One teacher's or student's profile; fetched only once one is picked. */
export function useSchoolPerson<K extends SchoolPersonResource>(
  resource: K,
  organization: string,
  id: string | undefined
) {
  return useQuery(platformQueries.schoolPerson(resource, organization, id ?? '', !!id));
}

/** A school admin's page: profile, account and recent sign-ins. */
export const useSchoolAdmin = (id: string | undefined) => useQuery(platformQueries.schoolAdmin(id));

export const useStaff = (params: ListParams, enabled = true) =>
  useQuery(platformQueries.staff(params, enabled));

export const useStaffMember = (id: string | undefined) => useQuery(platformQueries.staffMember(id));

/** Every active agent (all pages), for the "assign agent" pickers and filters. */
export const useActiveAgents = (enabled = true) => useQuery(platformQueries.activeAgents(enabled));

export const useMasterTables = () => useQuery(platformQueries.masterTables());

export const useMasterRecords = (key: string | undefined, params: ListParams) =>
  useQuery(platformQueries.masterRecords(key, params));

/** One master record; pass no id (adding a record) to skip the request. */
export const useMasterRecord = (key: string, id: string | undefined) =>
  useQuery(platformQueries.masterRecord(key, id));

/** Engineers and agents a complaint can be assigned to. */
export const useTicketAssignees = (enabled = true) =>
  useQuery(platformQueries.ticketAssignees(enabled));

export const usePlatformFeedbackTicket = (id: string | undefined) =>
  useQuery(platformQueries.feedbackTicket(id));

export const usePlatformFeedback = (params: ListParams) =>
  useQuery(platformQueries.feedback(params));

export const useFeedbackSummary = (params: ListParams) =>
  useQuery(platformQueries.feedbackSummary(params));

export const useReviewSummary = () => useQuery(platformQueries.reviewSummary());

export const usePlatformReviews = (params: ListParams) => useQuery(platformQueries.reviews(params));

export const useBackgroundTasks = (params: ListParams) =>
  useQuery(platformQueries.backgroundTasks(params));

export const useBackgroundTaskSummary = (days: number) =>
  useQuery(platformQueries.backgroundTaskSummary(days));

// Store -------------------------------------------------------------------------------

export const useCatalogMeta = () => useQuery(platformQueries.catalogMeta());

export const useCategories = () => useQuery(platformQueries.categories());

export const useProducts = (params: ListParams) => useQuery(platformQueries.products(params));

export const useProduct = (id: string | undefined) => useQuery(platformQueries.product(id));

export const useDesigns = (params: ListParams) => useQuery(platformQueries.designs(params));

export const useDesign = (id: string | undefined) => useQuery(platformQueries.design(id));

export const useIdCardFields = (organization: string | undefined, design: string | undefined) =>
  useQuery(platformQueries.idCardFields(organization, design));

export const useDesignRequests = (params: ListParams) =>
  useQuery(platformQueries.designRequests(params));

export const useDesignRequest = (id: string | undefined) =>
  useQuery(platformQueries.designRequest(id));

export const usePlatformOrders = (params: ListParams) => useQuery(platformQueries.orders(params));

export const useOrderTabs = () => useQuery(platformQueries.orderTabs());

export const usePlatformOrder = (id: string | undefined) => useQuery(platformQueries.order(id));

export const useOrderLine = (id: string | undefined, item: number) =>
  useQuery(platformQueries.orderLine(id, item));

export const useLineStudent = (id: string | undefined, item: number, student: string | null) =>
  useQuery(platformQueries.lineStudent(id, item, student));

export const useShipmentLabel = (id: string | undefined) =>
  useQuery(platformQueries.shipmentLabel(id));
