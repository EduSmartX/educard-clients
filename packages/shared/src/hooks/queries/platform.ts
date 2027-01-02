/**
 * Shared React Query definitions for the EduCard platform console.
 *
 * The web console and the mobile app pass these to their own `useQuery` /
 * `useMutation` (the shared package never imports React Query itself), so both apps
 * use the same cache keys, refresh rules and invalidations:
 *
 * ```
 * const queries = createPlatformQueries(platformApi, platformStoreApi);
 * const { data } = useQuery(queries.organization(id));
 * ```
 */

import { QueryKeys } from "../../constants/query-keys";
import type { DesignRequestEducardAction } from "../../constants/store-constants";
import type {
  CategoryPayload,
  IdCardFieldPayload,
  LineActionPayload,
  OrderAction,
  PlatformShipmentEventPayload,
  PlatformStoreApi,
} from "../../api/platform-store";
import type {
  FeedbackUpdatePayload,
  ListParams,
  MasterPayload,
  PlatformApi,
  SchoolPersonResource,
  SchoolResource,
  UploadFile,
} from "../../api/platform";
import type { ApiDetailResponse } from "../../types/common";
import type { EducardStaffPayload } from "../../types/platform";
import { getErrorMessage } from "../../utils/error-handler";
import type { PhotoCrop } from "../../utils/photo-crop";

/** A query key, or a prefix of one (every key starting with it). */
export type PlatformQueryKey = readonly unknown[];

interface QueryExtras {
  enabled?: boolean;
  staleTime?: number;
  refetchOnWindowFocus?: boolean;
  /** Keep the previous result on screen while new filters load. */
  keepPrevious?: boolean;
}

/** `placeholderData` that keeps the previous result while the next one loads. */
const placeholder = <R>(keep: boolean | undefined) =>
  keep ? (previous: R | undefined) => previous : undefined;

/** A detail request; `select` hands components the payload without the envelope. */
function detailQuery<T, K extends PlatformQueryKey>(
  queryKey: K,
  queryFn: () => Promise<ApiDetailResponse<T>>,
  { keepPrevious, ...extras }: QueryExtras = {},
) {
  return {
    queryKey,
    queryFn,
    select: (response: ApiDetailResponse<T>): T => response.data,
    placeholderData: placeholder<ApiDetailResponse<T>>(keepPrevious),
    ...extras,
  };
}

/** A paged list request (the whole response, for its pagination). */
function listQuery<R, K extends PlatformQueryKey>(
  queryKey: K,
  queryFn: () => Promise<R>,
  { keepPrevious = true, ...extras }: QueryExtras = {},
) {
  return {
    queryKey,
    queryFn,
    placeholderData: placeholder<R>(keepPrevious),
    ...extras,
  };
}

const FIVE_MINUTES = 5 * 60 * 1000;

// Tickets are a shared work queue: someone may assign or update one at any moment, so
// they refresh after 30 seconds and whenever the app comes back into focus.
const LIVE_TICKETS = { staleTime: 30 * 1000, refetchOnWindowFocus: true };

const ACTIVE_AGENTS: ListParams = { role: "educard_agent", is_active: "true" };

export function createPlatformQueries(
  api: PlatformApi,
  store: PlatformStoreApi,
) {
  const P = QueryKeys.PLATFORM;
  return {
    // Dashboard & schools ---------------------------------------------------------
    dashboard: () => detailQuery(P.DASHBOARD, api.fetchPlatformDashboard),
    organizations: (params: ListParams) =>
      listQuery(P.ORGANIZATIONS(params), () => api.fetchOrganizations(params)),
    organization: (id: string | undefined) =>
      detailQuery(
        P.ORGANIZATION(id ?? ""),
        () => api.fetchOrganization(id ?? ""),
        { enabled: !!id },
      ),
    locations: () =>
      detailQuery(P.LOCATIONS, api.fetchLocations, { staleTime: FIVE_MINUTES }),
    /** The territory master, for pickers and filters. */
    territories: (enabled = true) =>
      detailQuery(P.TERRITORIES, api.fetchTerritories, {
        staleTime: FIVE_MINUTES,
        enabled,
      }),
    schoolData: <T>(
      resource: SchoolResource,
      params: ListParams,
      enabled = true,
    ) =>
      listQuery(
        P.SCHOOL_DATA(resource, params),
        () => api.fetchSchoolData<T>(resource, params),
        { enabled },
      ),
    /** One teacher's or student's profile (masked contact details). */
    schoolPerson: <K extends SchoolPersonResource>(
      resource: K,
      organization: string,
      id: string,
      enabled = true,
    ) =>
      detailQuery(
        P.SCHOOL_PERSON(resource, organization, id),
        () => api.fetchSchoolPerson(resource, organization, id),
        { enabled: enabled && !!id },
      ),

    /** A school admin's page: profile, account and recent sign-ins. */
    schoolAdmin: (id: string | undefined) =>
      detailQuery(
        P.SCHOOL_ADMIN(id ?? ""),
        () => api.fetchSchoolAdmin(id ?? ""),
        { enabled: !!id },
      ),

    // EduCard staff ----------------------------------------------------------------
    staff: (params: ListParams, enabled = true) =>
      listQuery(P.STAFF(params), () => api.fetchStaff(params), { enabled }),
    staffMember: (id: string | undefined) =>
      detailQuery(
        P.STAFF_MEMBER(id ?? ""),
        () => api.fetchStaffMember(id ?? ""),
        { enabled: !!id },
      ),
    /** Every active agent (all pages), for the "assign agent" pickers and filters. */
    activeAgents: (enabled = true) =>
      listQuery(
        P.STAFF({ ...ACTIVE_AGENTS, all: "true" }),
        () => api.fetchAllStaff(ACTIVE_AGENTS),
        { enabled, keepPrevious: false },
      ),

    // Master tables ----------------------------------------------------------------
    masterTables: () =>
      detailQuery(P.MASTERS, api.fetchMasterTables, {
        staleTime: FIVE_MINUTES,
      }),
    masterRecords: (key: string | undefined, params: ListParams) =>
      listQuery(
        P.MASTER_RECORDS(key ?? "", params),
        () => api.fetchMasterRecords(key ?? "", params),
        { enabled: !!key },
      ),
    /** One master record; pass no id (adding a record) to skip the request. */
    masterRecord: (key: string, id: string | undefined) =>
      detailQuery(
        P.MASTER_RECORD(key, id ?? ""),
        () => api.fetchMasterRecord(key, id ?? ""),
        { enabled: !!key && !!id },
      ),

    // Complaints & feedback --------------------------------------------------------
    /** Engineers and agents a complaint can be assigned to. */
    ticketAssignees: (enabled = true) =>
      detailQuery(P.FEEDBACK_ASSIGNEES, api.fetchTicketAssignees, {
        enabled,
        staleTime: 60_000,
      }),
    feedbackTicket: (id: string | undefined) =>
      detailQuery(
        P.FEEDBACK_TICKET(id ?? ""),
        () => api.fetchPlatformFeedbackTicket(id ?? ""),
        { enabled: !!id, ...LIVE_TICKETS },
      ),
    feedback: (params: ListParams) =>
      listQuery(P.FEEDBACK(params), () => api.fetchPlatformFeedback(params), {
        ...LIVE_TICKETS,
      }),
    feedbackSummary: (params: ListParams) =>
      detailQuery(
        P.FEEDBACK_SUMMARY(params),
        () => api.fetchFeedbackSummary(params),
        { keepPrevious: true, ...LIVE_TICKETS },
      ),
    reviewSummary: () => detailQuery(P.REVIEWS_SUMMARY, api.fetchReviewSummary),
    reviews: (params: ListParams) =>
      listQuery(P.REVIEWS(params), () => api.fetchPlatformReviews(params)),
    backgroundTasks: (params: ListParams) =>
      listQuery(
        P.BACKGROUND_TASKS(params),
        () => api.fetchBackgroundTasks(params),
        LIVE_TICKETS,
      ),
    backgroundTaskSummary: (days: number) =>
      detailQuery(
        P.BACKGROUND_TASKS_SUMMARY(days),
        () => api.fetchBackgroundTaskSummary(days),
        { keepPrevious: true, ...LIVE_TICKETS },
      ),

    // Store: catalog ---------------------------------------------------------------
    catalogMeta: () => detailQuery(P.CATALOG_META, store.fetchCatalogMeta),
    categories: () => detailQuery(P.CATEGORIES, store.fetchCategories),
    products: (params: ListParams) =>
      detailQuery(P.PRODUCTS(params), () => store.fetchProducts(params), {
        keepPrevious: true,
      }),
    product: (id: string | undefined) =>
      detailQuery(P.PRODUCT(id ?? ""), () => store.fetchProduct(id ?? ""), {
        enabled: !!id,
      }),
    designs: (params: ListParams) =>
      detailQuery(P.DESIGNS(params), () => store.fetchDesigns(params)),
    design: (id: string | undefined) =>
      detailQuery(P.DESIGN(id ?? ""), () => store.fetchDesign(id ?? ""), {
        enabled: !!id,
      }),
    idCardFields: (
      organization: string | undefined,
      design: string | undefined,
    ) =>
      detailQuery(
        P.ID_CARD_FIELDS(organization ?? "", design ?? ""),
        () => store.fetchIdCardFields(organization ?? "", design ?? ""),
        { enabled: !!organization && !!design },
      ),
    designRequests: (params: ListParams) =>
      detailQuery(
        P.DESIGN_REQUESTS(params),
        () => store.fetchDesignRequests(params),
        { keepPrevious: true },
      ),
    designRequest: (id: string | undefined) =>
      detailQuery(
        P.DESIGN_REQUEST(id ?? ""),
        () => store.fetchDesignRequest(id ?? ""),
        { enabled: !!id },
      ),

    // Store: order desk ------------------------------------------------------------
    orders: (params: ListParams) =>
      listQuery(P.ORDERS(params), () => store.fetchPlatformOrders(params)),
    orderTabs: (params: ListParams = {}) =>
      detailQuery(P.ORDER_TABS(params), () => store.fetchOrderTabs(params)),
    orderProducts: (params: ListParams = {}) =>
      detailQuery(P.ORDER_PRODUCTS(params), () =>
        store.fetchOrderProducts(params),
      ),
    order: (id: string | undefined) =>
      detailQuery(P.ORDER(id ?? ""), () => store.fetchPlatformOrder(id ?? ""), {
        enabled: !!id,
      }),
    orderLine: (id: string | undefined, item: number) =>
      detailQuery(
        P.LINE(id ?? "", item),
        () => store.fetchOrderLine(id ?? "", item),
        { enabled: !!id && item > 0 },
      ),
    lineStudent: (
      id: string | undefined,
      item: number,
      student: string | null,
    ) =>
      detailQuery(
        P.LINE_STUDENT(id ?? "", item, student ?? ""),
        () => store.fetchLineStudent(id ?? "", item, student ?? ""),
        { enabled: !!id && item > 0 && !!student },
      ),
    shipmentLabel: (id: string | undefined) =>
      detailQuery(
        ["platform", "store", "shipment-label", id ?? ""] as const,
        () => store.fetchShipmentLabel(id ?? ""),
        { enabled: !!id },
      ),
  };
}

export type PlatformQueries = ReturnType<typeof createPlatformQueries>;

// Mutations ---------------------------------------------------------------------------

/**
 * One write: the request, the queries it makes stale, and the fallback error text.
 * Each app wraps it in `useMutation` with its own toasts.
 */
export interface PlatformMutation<
  TVariables,
  TResult extends { message: string },
> {
  mutationFn: (variables: TVariables) => Promise<TResult>;
  invalidate: PlatformQueryKey[];
  errorMessage: string;
}

/** How an app shows a write's outcome (sonner on the web, the toast on mobile). */
export interface PlatformNotify {
  success: (message: string) => void;
  error: (message: string) => void;
}

/**
 * `useMutation` options for a platform write: toast the backend's message and refresh
 * the affected queries on success; toast the backend reason (or the fallback) on error.
 */
export function platformMutationOptions<
  TVariables,
  TResult extends { message: string },
>(
  {
    mutationFn,
    invalidate,
    errorMessage,
  }: PlatformMutation<TVariables, TResult>,
  refresh: (queryKey: PlatformQueryKey) => void,
  notify: PlatformNotify,
) {
  return {
    mutationFn,
    onSuccess: (result: TResult) => {
      notify.success(result.message);
      invalidate.forEach(refresh);
    },
    onError: (error: unknown) =>
      notify.error(getErrorMessage(error, errorMessage)),
  };
}

const define = <TVariables, TResult extends { message: string }>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
  invalidate: PlatformQueryKey[],
  errorMessage: string,
): PlatformMutation<TVariables, TResult> => ({
  mutationFn,
  invalidate,
  errorMessage,
});

const ORGANIZATION_KEYS: PlatformQueryKey[] = [QueryKeys.PLATFORM.ALL];
// Prefix keys: every filtered staff list refreshes.
const STAFF_KEYS: PlatformQueryKey[] = [["platform", "staff"]];
const SCHOOL_ADMIN_KEYS: PlatformQueryKey[] = [["platform", "school-admins"]];
const FEEDBACK_KEYS: PlatformQueryKey[] = [
  ["platform", "feedback"],
  QueryKeys.PLATFORM.DASHBOARD,
];
// Prefix key: every filtered review list and the moderation counts refresh.
const REVIEW_KEYS: PlatformQueryKey[] = [["platform", "reviews"]];
const CATALOG_KEYS: PlatformQueryKey[] = [["platform", "store"]];
const ORDER_KEYS: PlatformQueryKey[] = [
  ["platform", "store", "order"],
  ["platform", "store", "orders"],
];

// Editing the territory master also refreshes the territory pickers and filters. The
// masters key is a prefix of every master's keys, so the summary counts refresh too.
const masterKeys = (key: string): PlatformQueryKey[] => [
  QueryKeys.PLATFORM.MASTERS,
  ...(key === "territories" ? [QueryKeys.PLATFORM.TERRITORIES] : []),
];

interface Reason {
  id: string;
  reason: string;
}

export function createPlatformMutations(
  api: PlatformApi,
  store: PlatformStoreApi,
) {
  return {
    // Schools ------------------------------------------------------------------------
    approveOrganization: define(
      ({ id, reason }: Reason) => api.approveOrganization(id, reason),
      ORGANIZATION_KEYS,
      "Could not approve this organization",
    ),
    rejectOrganization: define(
      ({ id, reason }: Reason) => api.rejectOrganization(id, reason),
      ORGANIZATION_KEYS,
      "Could not reject this organization",
    ),
    assignAgent: define(
      ({
        id,
        agent,
        territory,
      }: {
        id: string;
        agent: string | null;
        territory?: string | null;
      }) => api.assignAgent(id, agent, territory),
      ORGANIZATION_KEYS,
      "Could not assign the agent",
    ),

    // School admins -----------------------------------------------------------------
    resendSchoolAdminInvite: define(
      (id: string) => api.resendSchoolAdminInvite(id),
      SCHOOL_ADMIN_KEYS,
      "Could not send the set-password email",
    ),
    signOutSchoolAdmin: define(
      (id: string) => api.signOutSchoolAdmin(id),
      SCHOOL_ADMIN_KEYS,
      "Could not sign the admin out",
    ),

    // EduCard staff ------------------------------------------------------------------
    saveStaff: define(
      ({ id, payload }: { id?: string; payload: EducardStaffPayload }) =>
        id ? api.updateStaff(id, payload) : api.createStaff(payload),
      STAFF_KEYS,
      "Could not save the staff member",
    ),
    setStaffActive: define(
      ({ id, active }: { id: string; active: boolean }) =>
        api.setStaffActive(id, active),
      STAFF_KEYS,
      "Could not change the account status",
    ),
    resendStaffInvite: define(
      (id: string) => api.resendStaffInvite(id),
      STAFF_KEYS,
      "Could not send the set-password email",
    ),
    deleteStaff: define(
      (id: string) => api.deleteStaff(id),
      STAFF_KEYS,
      "Could not delete the staff member",
    ),
    restoreStaff: define(
      (id: string) => api.restoreStaff(id),
      STAFF_KEYS,
      "Could not restore the staff member",
    ),
    /** Upload (file, with the ID card crop) or remove (null) the profile picture. */
    saveStaffPhoto: define(
      ({
        id,
        photo,
        crop,
      }: {
        id: string;
        photo: UploadFile | null;
        crop?: PhotoCrop;
      }) => api.saveStaffPhoto(id, photo, crop),
      STAFF_KEYS,
      "Could not save the profile picture",
    ),
    resetStaffPassword: define(
      ({ id, password }: { id: string; password: string }) =>
        api.resetStaffPassword(id, password),
      STAFF_KEYS,
      "Could not reset the password",
    ),

    // Master tables ------------------------------------------------------------------
    saveMasterRecord: (key: string) =>
      define(
        ({ id, payload }: { id?: string; payload: MasterPayload }) =>
          id
            ? api.updateMasterRecord(key, id, payload)
            : api.createMasterRecord(key, payload),
        masterKeys(key),
        "Could not save the record",
      ),
    deleteMasterRecord: (key: string) =>
      define(
        (id: string) => api.deleteMasterRecord(key, id),
        masterKeys(key),
        "Could not delete the record",
      ),
    restoreMasterRecord: (key: string) =>
      define(
        (id: string) => api.restoreMasterRecord(key, id),
        masterKeys(key),
        "Could not restore the record",
      ),

    // Complaints ---------------------------------------------------------------------
    updateFeedback: define(
      ({ id, ...payload }: FeedbackUpdatePayload & { id: string }) =>
        api.updatePlatformFeedback(id, payload),
      FEEDBACK_KEYS,
      "Could not update the ticket",
    ),

    // Reviews ------------------------------------------------------------------------
    approveReview: define(
      (id: string) => api.approveReview(id),
      REVIEW_KEYS,
      "Could not approve this review",
    ),
    hideReview: define(
      (id: string) => api.hideReview(id),
      REVIEW_KEYS,
      "Could not hide this review",
    ),

    // Store: catalog -----------------------------------------------------------------
    saveCategory: define(
      ({ id, payload }: { id?: string; payload: CategoryPayload }) =>
        store.saveCategory(payload, id),
      CATALOG_KEYS,
      "Could not save the category",
    ),
    deleteCategory: define(
      store.deleteCategory,
      CATALOG_KEYS,
      "Could not delete the category",
    ),
    saveProduct: define(
      ({ id, form }: { id?: string; form: FormData }) =>
        store.saveProduct(form, id),
      CATALOG_KEYS,
      "Could not save the product",
    ),
    deleteProduct: define(
      store.deleteProduct,
      CATALOG_KEYS,
      "Could not delete the product",
    ),
    saveDesign: define(
      ({ id, form }: { id?: string; form: FormData }) =>
        store.saveDesign(form, id),
      CATALOG_KEYS,
      "Could not save the design",
    ),
    deleteDesign: define(
      store.deleteDesign,
      CATALOG_KEYS,
      "Could not delete the design",
    ),
    saveIdCardField: define(
      ({ id, payload }: { id?: string; payload: IdCardFieldPayload }) =>
        store.saveIdCardField(payload, id),
      CATALOG_KEYS,
      "Could not save the field",
    ),
    deleteIdCardField: define(
      store.deleteIdCardField,
      CATALOG_KEYS,
      "Could not remove the field",
    ),
    moveDesignRequest: define(
      ({
        id,
        action,
        note,
      }: {
        id: string;
        action: DesignRequestEducardAction;
        note?: string;
      }) => store.moveDesignRequest(id, action, note),
      CATALOG_KEYS,
      "Could not update the design request",
    ),

    // Store: order desk --------------------------------------------------------------
    orderAction: (orderId: string) =>
      define(
        (action: OrderAction) => store.runOrderAction(orderId, action),
        ORDER_KEYS,
        "Could not update the order",
      ),
    lineAction: (orderId: string, item: number) =>
      define(
        (payload: LineActionPayload) =>
          store.runLineAction(orderId, item, payload),
        ORDER_KEYS,
        "Could not complete that step",
      ),
    shipmentEvent: define(
      ({
        id,
        payload,
      }: {
        id: string;
        payload: PlatformShipmentEventPayload;
      }) => store.recordShipmentEvent(id, payload),
      ORDER_KEYS,
      "Could not update the shipment",
    ),
  };
}

export type PlatformMutations = ReturnType<typeof createPlatformMutations>;
