/**
 * API client for the EduCard platform console: organizations, school data, staff,
 * master tables and complaints/feedback.
 */
import apiClient from '@/lib/api';
import {
  API_ENDPOINTS,
  type ApiDetailResponse,
  type ApiListResponse,
  type ApiMessageResponse,
  type EducardStaff,
  type EducardStaffPayload,
  type MasterRecord,
  type MasterRecordValue,
  type MasterTableSchema,
  type PlatformDashboard,
  type PlatformFeedback,
  type PlatformFeedbackSummary,
  type PlatformTicketAssignee,
  type PlatformLocation,
  type PlatformOrganizationDetail,
  type PlatformOrganizationRow,
  type PlatformReviewSummary,
  type PlatformTerritory,
} from '@educard/shared';

/** Query params as sent to list endpoints (empty values are dropped). */
export type ListParams = Record<string, string | number | undefined>;

/** The four school data sets an agent can browse for one organization. */
export type SchoolResource = 'teachers' | 'classes' | 'subjects' | 'students';

const SCHOOL_RESOURCE_ENDPOINTS: Record<SchoolResource, string> = {
  teachers: API_ENDPOINTS.PLATFORM.TEACHERS,
  classes: API_ENDPOINTS.PLATFORM.CLASSES,
  subjects: API_ENDPOINTS.PLATFORM.SUBJECTS,
  students: API_ENDPOINTS.PLATFORM.STUDENTS,
};

/** Drop empty filter values so the backend never sees `?state=`. */
export function cleanParams(params?: ListParams): ListParams | undefined {
  if (!params) {
    return undefined;
  }
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== '')
  );
}

// Dashboard & organizations --------------------------------------------------------

export async function fetchPlatformDashboard(): Promise<ApiDetailResponse<PlatformDashboard>> {
  const response = await apiClient.get(API_ENDPOINTS.PLATFORM.DASHBOARD);
  return response.data;
}

export async function fetchOrganizations(
  params?: ListParams
): Promise<ApiListResponse<PlatformOrganizationRow>> {
  const response = await apiClient.get(API_ENDPOINTS.PLATFORM.ORGANIZATIONS, {
    params: cleanParams(params),
  });
  return response.data;
}

export async function fetchOrganization(
  id: string
): Promise<ApiDetailResponse<PlatformOrganizationDetail>> {
  const response = await apiClient.get(API_ENDPOINTS.PLATFORM.ORGANIZATION_DETAIL(id));
  return response.data;
}

export async function fetchLocations(): Promise<ApiDetailResponse<PlatformLocation[]>> {
  const response = await apiClient.get(API_ENDPOINTS.PLATFORM.ORGANIZATION_LOCATIONS);
  return response.data;
}

export async function approveOrganization(
  id: string,
  reason: string
): Promise<ApiDetailResponse<PlatformOrganizationDetail>> {
  const response = await apiClient.post(API_ENDPOINTS.PLATFORM.ORGANIZATION_APPROVE(id), {
    reason,
  });
  return response.data;
}

export async function rejectOrganization(
  id: string,
  reason: string
): Promise<ApiDetailResponse<PlatformOrganizationDetail>> {
  const response = await apiClient.post(API_ENDPOINTS.PLATFORM.ORGANIZATION_REJECT(id), {
    reason,
  });
  return response.data;
}

/** Set the school's agent (null removes) and, when given, its territory (null clears). */
export async function assignAgent(
  id: string,
  agent: string | null,
  territory?: string | null
): Promise<ApiDetailResponse<PlatformOrganizationDetail>> {
  const response = await apiClient.post(API_ENDPOINTS.PLATFORM.ORGANIZATION_ASSIGN_AGENT(id), {
    agent,
    ...(territory === undefined ? {} : { territory }),
  });
  return response.data;
}

export async function fetchTerritories(): Promise<ApiDetailResponse<PlatformTerritory[]>> {
  const response = await apiClient.get(API_ENDPOINTS.PLATFORM.TERRITORIES);
  return response.data;
}

export async function fetchSchoolData<T>(
  resource: SchoolResource,
  params: ListParams
): Promise<ApiListResponse<T>> {
  const response = await apiClient.get(SCHOOL_RESOURCE_ENDPOINTS[resource], {
    params: cleanParams(params),
  });
  return response.data;
}

// EduCard staff --------------------------------------------------------------------

export async function fetchStaff(params?: ListParams): Promise<ApiListResponse<EducardStaff>> {
  const response = await apiClient.get(API_ENDPOINTS.PLATFORM.STAFF, {
    params: cleanParams(params),
  });
  return response.data;
}

// The API serves at most 100 rows a page; a picker needs every choice.
const ALL_PAGE_SIZE = 100;
const MAX_PAGES = 50;

/** Every staff member matching `params`, fetched page by page, as one list response. */
export async function fetchAllStaff(params?: ListParams): Promise<ApiListResponse<EducardStaff>> {
  const first = await fetchStaff({ ...params, page: 1, page_size: ALL_PAGE_SIZE });
  const rows = [...first.data];
  let last = first;
  while (last.pagination.has_next && last.pagination.current_page < MAX_PAGES) {
    last = await fetchStaff({
      ...params,
      page: last.pagination.current_page + 1,
      page_size: ALL_PAGE_SIZE,
    });
    rows.push(...last.data);
  }
  return {
    ...first,
    data: rows,
    pagination: { ...first.pagination, has_next: false, total_pages: 1, page_size: rows.length },
  };
}

export async function createStaff(
  payload: EducardStaffPayload
): Promise<ApiDetailResponse<EducardStaff>> {
  const response = await apiClient.post(API_ENDPOINTS.PLATFORM.STAFF, payload);
  return response.data;
}

export async function updateStaff(
  id: string,
  payload: Partial<EducardStaffPayload>
): Promise<ApiDetailResponse<EducardStaff>> {
  const response = await apiClient.patch(API_ENDPOINTS.PLATFORM.STAFF_DETAIL(id), payload);
  return response.data;
}

export async function setStaffActive(
  id: string,
  active: boolean
): Promise<ApiDetailResponse<EducardStaff>> {
  const url = active
    ? API_ENDPOINTS.PLATFORM.STAFF_ACTIVATE(id)
    : API_ENDPOINTS.PLATFORM.STAFF_DEACTIVATE(id);
  const response = await apiClient.post(url);
  return response.data;
}

export async function fetchStaffMember(id: string): Promise<ApiDetailResponse<EducardStaff>> {
  const response = await apiClient.get(API_ENDPOINTS.PLATFORM.STAFF_DETAIL(id));
  return response.data;
}

export async function resendStaffInvite(id: string): Promise<ApiDetailResponse<EducardStaff>> {
  const response = await apiClient.post(API_ENDPOINTS.PLATFORM.STAFF_RESEND_INVITE(id));
  return response.data;
}

/** Upload (file) or remove (null) the profile picture. */
export async function saveStaffPhoto(
  id: string,
  photo: File | null
): Promise<ApiDetailResponse<EducardStaff>> {
  const url = API_ENDPOINTS.PLATFORM.STAFF_PHOTO(id);
  if (!photo) {
    return (await apiClient.delete(url)).data;
  }
  const form = new FormData();
  form.append('photo', photo);
  const response = await apiClient.post(url, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

export async function resetStaffPassword(
  id: string,
  password: string
): Promise<ApiDetailResponse<EducardStaff>> {
  const response = await apiClient.post(API_ENDPOINTS.PLATFORM.STAFF_RESET_PASSWORD(id), {
    password,
  });
  return response.data;
}

// Master tables --------------------------------------------------------------------

export async function fetchMasterTables(): Promise<ApiDetailResponse<MasterTableSchema[]>> {
  const response = await apiClient.get(API_ENDPOINTS.PLATFORM.MASTERS);
  return response.data;
}

export async function fetchMasterRecords(
  key: string,
  params?: ListParams
): Promise<ApiListResponse<MasterRecord>> {
  const response = await apiClient.get(API_ENDPOINTS.PLATFORM.MASTER_RECORDS(key), {
    params: cleanParams(params),
  });
  return response.data;
}

export async function fetchMasterRecord(
  key: string,
  id: string
): Promise<ApiDetailResponse<MasterRecord>> {
  const response = await apiClient.get(API_ENDPOINTS.PLATFORM.MASTER_RECORD(key, id));
  return response.data;
}

export type MasterPayload = Record<string, MasterRecordValue>;

export async function createMasterRecord(
  key: string,
  payload: MasterPayload
): Promise<ApiDetailResponse<MasterRecord>> {
  const response = await apiClient.post(API_ENDPOINTS.PLATFORM.MASTER_RECORDS(key), payload);
  return response.data;
}

export async function updateMasterRecord(
  key: string,
  id: string,
  payload: MasterPayload
): Promise<ApiDetailResponse<MasterRecord>> {
  const response = await apiClient.patch(API_ENDPOINTS.PLATFORM.MASTER_RECORD(key, id), payload);
  return response.data;
}

export async function deleteMasterRecord(key: string, id: string): Promise<ApiMessageResponse> {
  const response = await apiClient.delete(API_ENDPOINTS.PLATFORM.MASTER_RECORD(key, id));
  return response.data;
}

export async function restoreMasterRecord(
  key: string,
  id: string
): Promise<ApiDetailResponse<MasterRecord>> {
  const response = await apiClient.post(API_ENDPOINTS.PLATFORM.MASTER_RESTORE(key, id));
  return response.data;
}

// Complaints & feedback --------------------------------------------------------------

export async function fetchPlatformFeedback(
  params?: ListParams
): Promise<ApiListResponse<PlatformFeedback>> {
  const response = await apiClient.get(API_ENDPOINTS.PLATFORM.FEEDBACK, {
    params: cleanParams(params),
  });
  return response.data;
}

export async function fetchPlatformFeedbackTicket(
  id: string
): Promise<ApiDetailResponse<PlatformFeedback>> {
  const response = await apiClient.get(API_ENDPOINTS.PLATFORM.FEEDBACK_DETAIL(id));
  return response.data;
}

export async function fetchFeedbackSummary(
  params?: ListParams
): Promise<ApiDetailResponse<PlatformFeedbackSummary>> {
  const response = await apiClient.get(API_ENDPOINTS.PLATFORM.FEEDBACK_SUMMARY, {
    params: cleanParams(params),
  });
  return response.data;
}

export async function updatePlatformFeedback(
  id: string,
  /**
   * assigned_to: an engineer's or agent's public id; '' takes it off whoever has it.
   * github_issue_url: a github.com issue / pull request link; '' unlinks it.
   */
  payload: {
    status?: string;
    admin_remarks?: string;
    assigned_to?: string;
    github_issue_url?: string;
  }
): Promise<ApiDetailResponse<PlatformFeedback>> {
  const response = await apiClient.patch(API_ENDPOINTS.PLATFORM.FEEDBACK_DETAIL(id), payload);
  return response.data;
}

export async function fetchTicketAssignees(): Promise<ApiDetailResponse<PlatformTicketAssignee[]>> {
  const response = await apiClient.get(API_ENDPOINTS.PLATFORM.FEEDBACK_ASSIGNEES);
  return response.data;
}

export async function fetchReviewSummary(): Promise<ApiDetailResponse<PlatformReviewSummary>> {
  const response = await apiClient.get(API_ENDPOINTS.PLATFORM.REVIEWS_SUMMARY);
  return response.data;
}
