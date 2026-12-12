/**
 * Read hooks for the EduCard platform console (organizations, staff, masters, feedback).
 */
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { QueryKeys } from '@educard/shared';
import {
  fetchFeedbackSummary,
  fetchLocations,
  fetchMasterRecord,
  fetchMasterRecords,
  fetchMasterTables,
  fetchOrganization,
  fetchOrganizations,
  fetchPlatformDashboard,
  fetchPlatformFeedback,
  fetchPlatformFeedbackTicket,
  fetchReviewSummary,
  fetchAllStaff,
  fetchSchoolData,
  fetchStaff,
  fetchStaffMember,
  fetchTerritories,
  fetchTicketAssignees,
  type ListParams,
  type SchoolResource,
} from '../api';

const FIVE_MINUTES = 5 * 60 * 1000;

export function usePlatformDashboard() {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.DASHBOARD,
    queryFn: fetchPlatformDashboard,
    select: (response) => response.data,
  });
}

export function useOrganizations(params: ListParams) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.ORGANIZATIONS(params),
    queryFn: () => fetchOrganizations(params),
    placeholderData: keepPreviousData,
  });
}

export function useOrganization(id: string | undefined) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.ORGANIZATION(id ?? ''),
    queryFn: () => fetchOrganization(id ?? ''),
    select: (response) => response.data,
    enabled: !!id,
  });
}

export function useLocations() {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.LOCATIONS,
    queryFn: fetchLocations,
    select: (response) => response.data,
    staleTime: FIVE_MINUTES,
  });
}

/** The territory master, for pickers and filters. */
export function useTerritories(enabled = true) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.TERRITORIES,
    queryFn: fetchTerritories,
    select: (response) => response.data,
    staleTime: FIVE_MINUTES,
    enabled,
  });
}

export function useSchoolData<T>(resource: SchoolResource, params: ListParams, enabled = true) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.SCHOOL_DATA(resource, params),
    queryFn: () => fetchSchoolData<T>(resource, params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useStaff(params: ListParams, enabled = true) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.STAFF(params),
    queryFn: () => fetchStaff(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useStaffMember(id: string | undefined) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.STAFF_MEMBER(id ?? ''),
    queryFn: () => fetchStaffMember(id as string),
    select: (response) => response.data,
    enabled: Boolean(id),
  });
}

const ACTIVE_AGENTS: ListParams = { role: 'educard_agent', is_active: 'true' };

/** Every active agent (all pages), for the "assign agent" pickers and filters. */
export function useActiveAgents(enabled = true) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.STAFF({ ...ACTIVE_AGENTS, all: 'true' }),
    queryFn: () => fetchAllStaff(ACTIVE_AGENTS),
    enabled,
  });
}

export function useMasterTables() {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.MASTERS,
    queryFn: fetchMasterTables,
    select: (response) => response.data,
    staleTime: FIVE_MINUTES,
  });
}

export function useMasterRecords(key: string | undefined, params: ListParams) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.MASTER_RECORDS(key ?? '', params),
    queryFn: () => fetchMasterRecords(key ?? '', params),
    placeholderData: keepPreviousData,
    enabled: !!key,
  });
}

/** One master record; pass no id (adding a record) to skip the request. */
export function useMasterRecord(key: string, id: string | undefined) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.MASTER_RECORD(key, id ?? ''),
    queryFn: () => fetchMasterRecord(key, id ?? ''),
    select: (response) => response.data,
    enabled: !!key && !!id,
  });
}

/** Engineers and agents a complaint can be assigned to. */
export function useTicketAssignees(enabled = true) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.FEEDBACK_ASSIGNEES,
    queryFn: fetchTicketAssignees,
    select: (response) => response.data,
    enabled,
    staleTime: 60_000,
  });
}

// Tickets are a shared work queue: someone may assign or update one at any moment, so
// they refresh after 30 seconds and whenever the tab comes back into focus.
const LIVE_TICKETS = { staleTime: 30 * 1000, refetchOnWindowFocus: true } as const;

export function usePlatformFeedbackTicket(id: string | undefined) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.FEEDBACK_TICKET(id ?? ''),
    queryFn: () => fetchPlatformFeedbackTicket(id ?? ''),
    select: (response) => response.data,
    enabled: !!id,
    ...LIVE_TICKETS,
  });
}

export function usePlatformFeedback(params: ListParams) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.FEEDBACK(params),
    queryFn: () => fetchPlatformFeedback(params),
    placeholderData: keepPreviousData,
    ...LIVE_TICKETS,
  });
}

export function useFeedbackSummary(params: ListParams) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.FEEDBACK_SUMMARY(params),
    queryFn: () => fetchFeedbackSummary(params),
    select: (response) => response.data,
    placeholderData: keepPreviousData,
    ...LIVE_TICKETS,
  });
}

export function useReviewSummary() {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.REVIEWS_SUMMARY,
    queryFn: fetchReviewSummary,
    select: (response) => response.data,
  });
}
