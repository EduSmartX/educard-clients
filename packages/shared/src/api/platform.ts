/**
 * Shared API - EduCard platform console: dashboard, schools, school data, EduCard
 * staff, master tables and complaints / feedback. Used by the web console and the
 * mobile app, each with its own axios client.
 */

import type { AxiosInstance } from "axios";
import { API_ENDPOINTS } from "../constants/api-endpoints";
import {
  ENCRYPTED_PASSWORD_PURPOSE,
  encryptPasswordFields,
  type LoginEncryptor,
} from "../utils/login-encryption";
import { fetchWholeList } from "../utils/pagination";
import { appendPhotoCrop, type PhotoCrop } from "../utils/photo-crop";
import type {
  ApiDetailResponse,
  ApiListResponse,
  ApiMessageResponse,
} from "../types/common";
import type {
  EducardStaff,
  EducardStaffPayload,
  MasterRecord,
  MasterRecordValue,
  MasterTableSchema,
  PlatformClass,
  PlatformDashboard,
  PlatformFeedback,
  PlatformFeedbackSummary,
  PlatformLocation,
  PlatformOrganizationDetail,
  PlatformOrganizationRow,
  PlatformBackgroundTask,
  PlatformBackgroundTaskSummary,
  PlatformReview,
  PlatformReviewSummary,
  PlatformSchoolAdmin,
  PlatformStudent,
  PlatformStudentDetail,
  PlatformSubject,
  PlatformTeacher,
  PlatformTeacherDetail,
  PlatformTerritory,
  PlatformTicketAssignee,
} from "../types/platform";

/** Query params as sent to list endpoints (empty values are dropped). */
export type ListParams = Record<string, string | number | undefined>;

/** The four school data sets an agent can browse for one organization. */
export type SchoolResource = "teachers" | "classes" | "subjects" | "students";

/** The row each school data set returns. */
export interface SchoolResourceRows {
  teachers: PlatformTeacher;
  classes: PlatformClass;
  subjects: PlatformSubject;
  students: PlatformStudent;
}

/** The school data sets with a profile behind each row. */
export type SchoolPersonResource = "teachers" | "students";

export interface SchoolPersonDetails {
  teachers: PlatformTeacherDetail;
  students: PlatformStudentDetail;
}

export type MasterPayload = Record<string, MasterRecordValue>;

/** A picked file: a Blob / File on the web, `{ uri, name, type }` in React Native. */
export type UploadFile = Blob | { uri: string; name: string; type: string };

export interface FeedbackUpdatePayload {
  status?: string;
  admin_remarks?: string;
  /** An engineer's or agent's public id; '' takes it off whoever has it. */
  assigned_to?: string;
  /** A github.com issue / pull request link; '' unlinks it. */
  github_issue_url?: string;
}

const PLATFORM = API_ENDPOINTS.PLATFORM;

const SCHOOL_RESOURCE_ENDPOINTS: Record<SchoolResource, string> = {
  teachers: PLATFORM.TEACHERS,
  classes: PLATFORM.CLASSES,
  subjects: PLATFORM.SUBJECTS,
  students: PLATFORM.STUDENTS,
};

/** Drop empty filter values so the backend never sees `?state=`. */
export function cleanParams(params?: ListParams): ListParams | undefined {
  if (!params) {
    return undefined;
  }
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== "",
    ),
  );
}

/** `encrypt`: the app's LoginEncryptor, for the one call that sends a password. */
export function createPlatformApi(
  client: AxiosInstance,
  encrypt: LoginEncryptor,
) {
  const get = async <T>(url: string, params?: ListParams): Promise<T> =>
    (await client.get<T>(url, { params: cleanParams(params) })).data;
  const post = async <T>(url: string, body?: unknown): Promise<T> =>
    (await client.post<T>(url, body)).data;
  const patch = async <T>(url: string, body: unknown): Promise<T> =>
    (await client.patch<T>(url, body)).data;

  const fetchStaff = (params?: ListParams) =>
    get<ApiListResponse<EducardStaff>>(PLATFORM.STAFF, params);

  return {
    // Dashboard & schools ---------------------------------------------------------
    fetchPlatformDashboard: () =>
      get<ApiDetailResponse<PlatformDashboard>>(PLATFORM.DASHBOARD),
    fetchOrganizations: (params?: ListParams) =>
      get<ApiListResponse<PlatformOrganizationRow>>(
        PLATFORM.ORGANIZATIONS,
        params,
      ),
    fetchOrganization: (id: string) =>
      get<ApiDetailResponse<PlatformOrganizationDetail>>(
        PLATFORM.ORGANIZATION_DETAIL(id),
      ),
    fetchLocations: () =>
      get<ApiDetailResponse<PlatformLocation[]>>(
        PLATFORM.ORGANIZATION_LOCATIONS,
      ),
    approveOrganization: (id: string, reason: string) =>
      post<ApiDetailResponse<PlatformOrganizationDetail>>(
        PLATFORM.ORGANIZATION_APPROVE(id),
        { reason },
      ),
    rejectOrganization: (id: string, reason: string) =>
      post<ApiDetailResponse<PlatformOrganizationDetail>>(
        PLATFORM.ORGANIZATION_REJECT(id),
        { reason },
      ),
    /** Set the school's agent (null removes) and, when given, its territory (null clears). */
    assignAgent: (
      id: string,
      agent: string | null,
      territory?: string | null,
    ) =>
      post<ApiDetailResponse<PlatformOrganizationDetail>>(
        PLATFORM.ORGANIZATION_ASSIGN_AGENT(id),
        { agent, ...(territory === undefined ? {} : { territory }) },
      ),
    fetchTerritories: () =>
      get<ApiDetailResponse<PlatformTerritory[]>>(PLATFORM.TERRITORIES),
    fetchSchoolData: <T>(resource: SchoolResource, params: ListParams) =>
      get<ApiListResponse<T>>(SCHOOL_RESOURCE_ENDPOINTS[resource], params),
    /** One teacher's or student's profile within a school. */
    fetchSchoolPerson: <K extends SchoolPersonResource>(
      resource: K,
      organization: string,
      id: string,
    ) =>
      get<ApiDetailResponse<SchoolPersonDetails[K]>>(
        `${SCHOOL_RESOURCE_ENDPOINTS[resource]}${id}/`,
        { organization },
      ),

    // EduCard staff ----------------------------------------------------------------
    fetchStaff,
    /** Every staff member matching `params`, fetched page by page, as one list response. */
    fetchAllStaff: (
      params?: ListParams,
    ): Promise<ApiListResponse<EducardStaff>> =>
      fetchWholeList({ ...params, page: 1 }, fetchStaff),
    fetchSchoolAdmin: (id: string) =>
      get<ApiDetailResponse<PlatformSchoolAdmin>>(PLATFORM.SCHOOL_ADMIN(id)),
    resendSchoolAdminInvite: (id: string) =>
      post<ApiDetailResponse<PlatformSchoolAdmin>>(
        PLATFORM.SCHOOL_ADMIN_RESEND_INVITE(id),
      ),
    signOutSchoolAdmin: (id: string) =>
      post<ApiDetailResponse<PlatformSchoolAdmin>>(
        PLATFORM.SCHOOL_ADMIN_SIGN_OUT(id),
      ),
    fetchStaffMember: (id: string) =>
      get<ApiDetailResponse<EducardStaff>>(PLATFORM.STAFF_DETAIL(id)),
    createStaff: (payload: EducardStaffPayload) =>
      post<ApiDetailResponse<EducardStaff>>(PLATFORM.STAFF, payload),
    updateStaff: (id: string, payload: Partial<EducardStaffPayload>) =>
      patch<ApiDetailResponse<EducardStaff>>(
        PLATFORM.STAFF_DETAIL(id),
        payload,
      ),
    setStaffActive: (id: string, active: boolean) =>
      post<ApiDetailResponse<EducardStaff>>(
        active ? PLATFORM.STAFF_ACTIVATE(id) : PLATFORM.STAFF_DEACTIVATE(id),
      ),
    resendStaffInvite: (id: string) =>
      post<ApiDetailResponse<EducardStaff>>(PLATFORM.STAFF_RESEND_INVITE(id)),
    /** Soft delete; an admin can restore them from the Deleted filter. */
    deleteStaff: async (id: string) =>
      (
        await client.delete<ApiDetailResponse<EducardStaff>>(
          PLATFORM.STAFF_DETAIL(id),
        )
      ).data,
    restoreStaff: (id: string) =>
      post<ApiDetailResponse<EducardStaff>>(PLATFORM.STAFF_RESTORE(id)),
    /**
     * Upload (file, with the ID card crop to keep) or remove (null) the profile picture.
     * React Native's FormData takes the `{ uri, name, type }` object as is.
     */
    saveStaffPhoto: async (
      id: string,
      photo: UploadFile | null,
      crop?: PhotoCrop,
    ): Promise<ApiDetailResponse<EducardStaff>> => {
      const url = PLATFORM.STAFF_PHOTO(id);
      if (!photo) {
        return (await client.delete<ApiDetailResponse<EducardStaff>>(url)).data;
      }
      const form = new FormData();
      form.append("photo", photo as Blob);
      if (crop) {
        appendPhotoCrop(form, crop);
      }
      const response = await client.post<ApiDetailResponse<EducardStaff>>(
        url,
        form,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      return response.data;
    },
    /** The password travels encrypted (utils/login-encryption.ts). */
    resetStaffPassword: async (id: string, password: string) =>
      post<ApiDetailResponse<EducardStaff>>(
        PLATFORM.STAFF_RESET_PASSWORD(id),
        await encryptPasswordFields(
          client,
          ENCRYPTED_PASSWORD_PURPOSE.STAFF_PASSWORD_RESET,
          { password },
          encrypt,
        ),
      ),

    // Master tables ----------------------------------------------------------------
    fetchMasterTables: () =>
      get<ApiDetailResponse<MasterTableSchema[]>>(PLATFORM.MASTERS),
    fetchMasterRecords: (key: string, params?: ListParams) =>
      get<ApiListResponse<MasterRecord>>(PLATFORM.MASTER_RECORDS(key), params),
    fetchMasterRecord: (key: string, id: string) =>
      get<ApiDetailResponse<MasterRecord>>(PLATFORM.MASTER_RECORD(key, id)),
    createMasterRecord: (key: string, payload: MasterPayload) =>
      post<ApiDetailResponse<MasterRecord>>(
        PLATFORM.MASTER_RECORDS(key),
        payload,
      ),
    updateMasterRecord: (key: string, id: string, payload: MasterPayload) =>
      patch<ApiDetailResponse<MasterRecord>>(
        PLATFORM.MASTER_RECORD(key, id),
        payload,
      ),
    deleteMasterRecord: async (
      key: string,
      id: string,
    ): Promise<ApiMessageResponse> =>
      (await client.delete<ApiMessageResponse>(PLATFORM.MASTER_RECORD(key, id)))
        .data,
    restoreMasterRecord: (key: string, id: string) =>
      post<ApiDetailResponse<MasterRecord>>(PLATFORM.MASTER_RESTORE(key, id)),

    // Complaints & feedback --------------------------------------------------------
    fetchPlatformFeedback: (params?: ListParams) =>
      get<ApiListResponse<PlatformFeedback>>(PLATFORM.FEEDBACK, params),
    fetchPlatformFeedbackTicket: (id: string) =>
      get<ApiDetailResponse<PlatformFeedback>>(PLATFORM.FEEDBACK_DETAIL(id)),
    fetchFeedbackSummary: (params?: ListParams) =>
      get<ApiDetailResponse<PlatformFeedbackSummary>>(
        PLATFORM.FEEDBACK_SUMMARY,
        params,
      ),
    updatePlatformFeedback: (id: string, payload: FeedbackUpdatePayload) =>
      patch<ApiDetailResponse<PlatformFeedback>>(
        PLATFORM.FEEDBACK_DETAIL(id),
        payload,
      ),
    fetchTicketAssignees: () =>
      get<ApiDetailResponse<PlatformTicketAssignee[]>>(
        PLATFORM.FEEDBACK_ASSIGNEES,
      ),
    fetchReviewSummary: () =>
      get<ApiDetailResponse<PlatformReviewSummary>>(PLATFORM.REVIEWS_SUMMARY),
    fetchPlatformReviews: (params?: ListParams) =>
      get<ApiListResponse<PlatformReview>>(PLATFORM.REVIEWS, params),
    /** EduCard admins only: show a written review on the public pages. */
    approveReview: (id: string) =>
      post<ApiDetailResponse<PlatformReview>>(PLATFORM.REVIEW_APPROVE(id)),
    /** EduCard admins only: take a review off the public pages. */
    hideReview: (id: string) =>
      post<ApiDetailResponse<PlatformReview>>(PLATFORM.REVIEW_HIDE(id)),

    // Background task records (EduCard admins and engineers) --------------------------
    fetchBackgroundTasks: (params?: ListParams) =>
      get<ApiListResponse<PlatformBackgroundTask>>(
        PLATFORM.BACKGROUND_TASKS,
        params,
      ),
    fetchBackgroundTaskSummary: (days: number) =>
      get<ApiDetailResponse<PlatformBackgroundTaskSummary>>(
        PLATFORM.BACKGROUND_TASKS_SUMMARY,
        { days: String(days) },
      ),
  };
}

export type PlatformApi = ReturnType<typeof createPlatformApi>;
