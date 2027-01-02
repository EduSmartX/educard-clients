/**
 * Shared API - the platform console's store: catalog (categories, products, ID card
 * designs) and the order desk (orders, ID card lines, shipments). Used by the web
 * console and the mobile app, each with its own axios client.
 *
 * Products and designs are saved in one multipart request each: details, properties,
 * options and pictures together (the same form the backend catalog services read).
 */

import type { AxiosInstance } from "axios";
import { API_ENDPOINTS } from "../constants/api-endpoints";
import type {
  ApiDetailResponse,
  ApiListResponse,
  ApiMessageResponse,
} from "../types/common";
import type {
  PlatformCatalogMeta,
  PlatformCategory,
  PlatformDesignDetail,
  PlatformDesignRow,
  PlatformLineDetail,
  PlatformLineStudentDetail,
  PlatformOrderDetail,
  PlatformOrderRow,
  PlatformProductDetail,
  PlatformProductRow,
  PlatformShipment,
  PlatformShipmentLabel,
  PlatformStatusTab,
} from "../types/platform";
import type {
  IdCardDesignRequest,
  IdCardDesignRequestDetail,
  IdCardFieldDefinition,
} from "../types/store";
import type { DesignRequestEducardAction } from "../constants/store-constants";
import { cleanParams, type ListParams } from "./platform";

/** A design's field in the console; `has_value` says whether the school filled it in. */
export interface PlatformIdCardField extends IdCardFieldDefinition {
  has_value: boolean;
  /** Whether the design's HTML prints it yet (false = added, not placed). */
  on_design: boolean;
}

export type IdCardFieldPayload = Partial<
  Omit<IdCardFieldDefinition, "public_id" | "design_public_id" | "design_name">
> & { organization?: string; design?: string };

export interface CategoryPayload {
  code?: string;
  display_name: string;
  description: string;
  display_order: number;
}

export interface StarterPayload {
  fields: { field: string; label: string; order: number }[];
  orientation: string;
  photo: boolean;
  logo: boolean;
  qr: boolean;
}

/** Order-level actions; each returns the refreshed order. */
export type OrderAction =
  | { kind: "status"; target: string; reason?: string }
  | { kind: "send_proof"; item: number; notes?: string }
  | { kind: "send_all_proofs" }
  | { kind: "ship" };

export interface LineActionPayload {
  action:
    | "save_correction"
    | "send_corrections"
    | "send_proof"
    | "send_reminder"
    | "start_processing";
  student?: string;
  fields?: string[];
  note?: string;
  notes?: string;
}

export interface PlatformShipmentEventPayload {
  status: string;
  location?: string;
  note?: string;
  expected_delivery_date?: string;
}

const MULTIPART = { headers: { "Content-Type": "multipart/form-data" } };
const STORE = API_ENDPOINTS.PLATFORM.STORE;

export function createPlatformStoreApi(client: AxiosInstance) {
  const get = async <T>(url: string, params?: ListParams): Promise<T> =>
    (await client.get<T>(url, { params: cleanParams(params) })).data;
  const post = async <T>(url: string, body?: unknown): Promise<T> =>
    (await client.post<T>(url, body)).data;
  const remove = async (url: string): Promise<ApiMessageResponse> =>
    (await client.delete<ApiMessageResponse>(url)).data;
  /** Create (POST to the list) or replace (PUT to the item) with a multipart form. */
  const saveForm = async <T>(
    listUrl: string,
    itemUrl: string | undefined,
    form: FormData,
  ): Promise<T> =>
    (itemUrl
      ? await client.put<T>(itemUrl, form, MULTIPART)
      : await client.post<T>(listUrl, form, MULTIPART)
    ).data;

  return {
    // Catalog ----------------------------------------------------------------------
    fetchCatalogMeta: () =>
      get<ApiDetailResponse<PlatformCatalogMeta>>(STORE.CATALOG_META),
    fetchCategories: () =>
      get<ApiDetailResponse<PlatformCategory[]>>(STORE.CATEGORIES),
    saveCategory: async (
      payload: CategoryPayload,
      id?: string,
    ): Promise<ApiDetailResponse<PlatformCategory>> =>
      (id
        ? await client.patch<ApiDetailResponse<PlatformCategory>>(
            STORE.CATEGORY(id),
            payload,
          )
        : await client.post<ApiDetailResponse<PlatformCategory>>(
            STORE.CATEGORIES,
            payload,
          )
      ).data,
    deleteCategory: (id: string) => remove(STORE.CATEGORY(id)),
    fetchProducts: (params?: ListParams) =>
      get<ApiDetailResponse<PlatformProductRow[]>>(STORE.PRODUCTS, params),
    fetchProduct: (id: string) =>
      get<ApiDetailResponse<PlatformProductDetail>>(STORE.PRODUCT(id)),
    saveProduct: (form: FormData, id?: string) =>
      saveForm<ApiDetailResponse<PlatformProductDetail>>(
        STORE.PRODUCTS,
        id && STORE.PRODUCT(id),
        form,
      ),
    deleteProduct: (id: string) => remove(STORE.PRODUCT(id)),
    fetchDesigns: (params?: ListParams) =>
      get<ApiDetailResponse<PlatformDesignRow[]>>(STORE.DESIGNS, params),
    fetchDesign: (id: string) =>
      get<ApiDetailResponse<PlatformDesignDetail>>(STORE.DESIGN(id)),
    saveDesign: (form: FormData, id?: string) =>
      saveForm<ApiDetailResponse<PlatformDesignDetail>>(
        STORE.DESIGNS,
        id && STORE.DESIGN(id),
        form,
      ),
    deleteDesign: (id: string) => remove(STORE.DESIGN(id)),
    /** PNG of the design exactly as typed (saved or not), with sample details. */
    previewDesign: async (form: FormData): Promise<Blob> =>
      (
        await client.post<Blob>(STORE.DESIGN_PREVIEW, form, {
          ...MULTIPART,
          responseType: "blob",
        })
      ).data,
    fetchStarterHtml: (payload: StarterPayload) =>
      post<ApiDetailResponse<{ html: string }>>(STORE.DESIGN_STARTER, payload),

    // A school design's own extra ID card fields ------------------------------------
    /** Every field of the design, each saying whether its HTML prints it yet. */
    fetchIdCardFields: (organization: string, design: string) =>
      get<ApiDetailResponse<PlatformIdCardField[]>>(STORE.ID_CARD_FIELDS, {
        organization,
        design,
      }),
    /** Creates a field (give `organization` and `design`) or, with an id, changes one. */
    saveIdCardField: async (payload: IdCardFieldPayload, id?: string) =>
      id
        ? (
            await client.patch<ApiDetailResponse<PlatformIdCardField>>(
              STORE.ID_CARD_FIELD(id),
              payload,
            )
          ).data
        : post<ApiDetailResponse<PlatformIdCardField>>(
            STORE.ID_CARD_FIELDS,
            payload,
          ),
    deleteIdCardField: (id: string) => remove(STORE.ID_CARD_FIELD(id)),

    // Schools' own artwork (design requests) ---------------------------------------
    /** Filters: stage (a stage or "open"), school (public_id), search. */
    fetchDesignRequests: (params?: ListParams) =>
      get<ApiDetailResponse<IdCardDesignRequest[]>>(
        STORE.DESIGN_REQUESTS,
        params,
      ),
    fetchDesignRequest: (id: string) =>
      get<ApiDetailResponse<IdCardDesignRequestDetail>>(
        STORE.DESIGN_REQUEST(id),
      ),
    moveDesignRequest: (
      id: string,
      action: DesignRequestEducardAction,
      note = "",
    ) =>
      post<ApiDetailResponse<IdCardDesignRequestDetail>>(
        STORE.DESIGN_REQUEST_MOVE(id, action.replaceAll("_", "-")),
        { note },
      ),

    // Orders -----------------------------------------------------------------------
    fetchPlatformOrders: (params?: ListParams) =>
      get<ApiListResponse<PlatformOrderRow>>(STORE.ORDERS, params),
    fetchOrderTabs: (params?: ListParams) =>
      get<ApiDetailResponse<PlatformStatusTab[]>>(STORE.ORDER_TABS, params),
    /** [{value, label}] for each product the orders hold (?organization= for one school). */
    fetchOrderProducts: (params?: ListParams) =>
      get<ApiDetailResponse<{ value: string; label: string }[]>>(
        STORE.ORDER_PRODUCTS,
        params,
      ),
    fetchPlatformOrder: (id: string) =>
      get<ApiDetailResponse<PlatformOrderDetail>>(STORE.ORDER(id)),
    runOrderAction: (id: string, action: OrderAction) => {
      const routes = {
        status: STORE.ORDER_STATUS(id),
        send_proof: STORE.ORDER_SEND_PROOF(id),
        send_all_proofs: STORE.ORDER_SEND_ALL_PROOFS(id),
        ship: STORE.ORDER_SHIP(id),
      };
      const { kind, ...body } = action;
      return post<ApiDetailResponse<PlatformOrderDetail>>(routes[kind], body);
    },
    fetchOrderLine: (id: string, item: number) =>
      get<ApiDetailResponse<PlatformLineDetail>>(STORE.LINE(id, item)),
    fetchLineStudent: (id: string, item: number, student: string) =>
      get<ApiDetailResponse<PlatformLineStudentDetail>>(
        STORE.LINE_STUDENT(id, item, student),
      ),
    runLineAction: (id: string, item: number, payload: LineActionPayload) =>
      post<ApiMessageResponse>(STORE.LINE_ACTION(id, item), payload),
    fetchShipmentLabel: (id: string) =>
      get<ApiDetailResponse<PlatformShipmentLabel>>(STORE.SHIPMENT_LABEL(id)),
    recordShipmentEvent: (id: string, payload: PlatformShipmentEventPayload) =>
      post<ApiDetailResponse<PlatformShipment>>(
        STORE.SHIPMENT_EVENTS(id),
        payload,
      ),
  };
}

export type PlatformStoreApi = ReturnType<typeof createPlatformStoreApi>;
