/**
 * API client for the platform console's store: catalog (categories, products, ID card
 * designs) and the order desk (orders, ID card lines, shipments).
 *
 * Products and designs are saved in one multipart request each: details, properties,
 * options and pictures together (the same form the backend catalog services read).
 */
import apiClient from '@/lib/api';
import {
  API_ENDPOINTS,
  type ApiDetailResponse,
  type ApiListResponse,
  type ApiMessageResponse,
  type PlatformCatalogMeta,
  type PlatformCategory,
  type PlatformDesignDetail,
  type PlatformDesignRow,
  type PlatformLineDetail,
  type PlatformLineStudentDetail,
  type PlatformOrderDetail,
  type PlatformOrderRow,
  type PlatformProductDetail,
  type PlatformProductRow,
  type PlatformShipment,
  type PlatformShipmentLabel,
  type PlatformStatusTab,
} from '@educard/shared';
import { cleanParams, type ListParams } from './platform-api';

const MULTIPART = { headers: { 'Content-Type': 'multipart/form-data' } };
const STORE = API_ENDPOINTS.PLATFORM.STORE;

// Catalog -----------------------------------------------------------------------------

export async function fetchCatalogMeta(): Promise<ApiDetailResponse<PlatformCatalogMeta>> {
  const response = await apiClient.get(STORE.CATALOG_META);
  return response.data;
}

export async function fetchCategories(): Promise<ApiDetailResponse<PlatformCategory[]>> {
  const response = await apiClient.get(STORE.CATEGORIES);
  return response.data;
}

export interface CategoryPayload {
  code?: string;
  display_name: string;
  description: string;
  display_order: number;
}

export async function saveCategory(
  payload: CategoryPayload,
  id?: string
): Promise<ApiDetailResponse<PlatformCategory>> {
  const response = id
    ? await apiClient.patch(STORE.CATEGORY(id), payload)
    : await apiClient.post(STORE.CATEGORIES, payload);
  return response.data;
}

export async function deleteCategory(id: string): Promise<ApiMessageResponse> {
  const response = await apiClient.delete(STORE.CATEGORY(id));
  return response.data;
}

export async function fetchProducts(
  params?: ListParams
): Promise<ApiDetailResponse<PlatformProductRow[]>> {
  const response = await apiClient.get(STORE.PRODUCTS, { params: cleanParams(params) });
  return response.data;
}

export async function fetchProduct(id: string): Promise<ApiDetailResponse<PlatformProductDetail>> {
  const response = await apiClient.get(STORE.PRODUCT(id));
  return response.data;
}

export async function saveProduct(
  form: FormData,
  id?: string
): Promise<ApiDetailResponse<PlatformProductDetail>> {
  const response = id
    ? await apiClient.put(STORE.PRODUCT(id), form, MULTIPART)
    : await apiClient.post(STORE.PRODUCTS, form, MULTIPART);
  return response.data;
}

export async function deleteProduct(id: string): Promise<ApiMessageResponse> {
  const response = await apiClient.delete(STORE.PRODUCT(id));
  return response.data;
}

export async function fetchDesigns(
  params?: ListParams
): Promise<ApiDetailResponse<PlatformDesignRow[]>> {
  const response = await apiClient.get(STORE.DESIGNS, { params: cleanParams(params) });
  return response.data;
}

export async function fetchDesign(id: string): Promise<ApiDetailResponse<PlatformDesignDetail>> {
  const response = await apiClient.get(STORE.DESIGN(id));
  return response.data;
}

export async function saveDesign(
  form: FormData,
  id?: string
): Promise<ApiDetailResponse<PlatformDesignDetail>> {
  const response = id
    ? await apiClient.put(STORE.DESIGN(id), form, MULTIPART)
    : await apiClient.post(STORE.DESIGNS, form, MULTIPART);
  return response.data;
}

export async function deleteDesign(id: string): Promise<ApiMessageResponse> {
  const response = await apiClient.delete(STORE.DESIGN(id));
  return response.data;
}

/** PNG of the design exactly as typed (saved or not), with sample details. */
export async function previewDesign(form: FormData): Promise<Blob> {
  const response = await apiClient.post(STORE.DESIGN_PREVIEW, form, {
    ...MULTIPART,
    responseType: 'blob',
  });
  return response.data;
}

export interface StarterPayload {
  fields: { field: string; label: string; order: number }[];
  orientation: string;
  photo: boolean;
  logo: boolean;
  qr: boolean;
}

export async function fetchStarterHtml(
  payload: StarterPayload
): Promise<ApiDetailResponse<{ html: string }>> {
  const response = await apiClient.post(STORE.DESIGN_STARTER, payload);
  return response.data;
}

// Orders ------------------------------------------------------------------------------

export async function fetchPlatformOrders(
  params?: ListParams
): Promise<ApiListResponse<PlatformOrderRow>> {
  const response = await apiClient.get(STORE.ORDERS, { params: cleanParams(params) });
  return response.data;
}

export async function fetchOrderTabs(): Promise<ApiDetailResponse<PlatformStatusTab[]>> {
  const response = await apiClient.get(STORE.ORDER_TABS);
  return response.data;
}

export async function fetchPlatformOrder(
  id: string
): Promise<ApiDetailResponse<PlatformOrderDetail>> {
  const response = await apiClient.get(STORE.ORDER(id));
  return response.data;
}

/** Order-level actions; each returns the refreshed order. */
export type OrderAction =
  | { kind: 'status'; target: string; reason?: string }
  | { kind: 'send_proof'; item: number; notes?: string }
  | { kind: 'send_all_proofs' }
  | { kind: 'ship' };

export async function runOrderAction(
  id: string,
  action: OrderAction
): Promise<ApiDetailResponse<PlatformOrderDetail>> {
  const routes = {
    status: STORE.ORDER_STATUS(id),
    send_proof: STORE.ORDER_SEND_PROOF(id),
    send_all_proofs: STORE.ORDER_SEND_ALL_PROOFS(id),
    ship: STORE.ORDER_SHIP(id),
  };
  const { kind, ...body } = action;
  const response = await apiClient.post(routes[kind], body);
  return response.data;
}

export async function fetchOrderLine(
  id: string,
  item: number
): Promise<ApiDetailResponse<PlatformLineDetail>> {
  const response = await apiClient.get(STORE.LINE(id, item));
  return response.data;
}

export async function fetchLineStudent(
  id: string,
  item: number,
  student: string
): Promise<ApiDetailResponse<PlatformLineStudentDetail>> {
  const response = await apiClient.get(STORE.LINE_STUDENT(id, item, student));
  return response.data;
}

export interface LineActionPayload {
  action:
    | 'save_correction'
    | 'send_corrections'
    | 'send_proof'
    | 'send_reminder'
    | 'start_processing';
  student?: string;
  fields?: string[];
  note?: string;
  notes?: string;
}

export async function runLineAction(
  id: string,
  item: number,
  payload: LineActionPayload
): Promise<ApiMessageResponse> {
  const response = await apiClient.post(STORE.LINE_ACTION(id, item), payload);
  return response.data;
}

export async function fetchShipmentLabel(
  id: string
): Promise<ApiDetailResponse<PlatformShipmentLabel>> {
  const response = await apiClient.get(STORE.SHIPMENT_LABEL(id));
  return response.data;
}

export interface ShipmentEventPayload {
  status: string;
  location?: string;
  note?: string;
  expected_delivery_date?: string;
}

export async function recordShipmentEvent(
  id: string,
  payload: ShipmentEventPayload
): Promise<ApiDetailResponse<PlatformShipment>> {
  const response = await apiClient.post(STORE.SHIPMENT_EVENTS(id), payload);
  return response.data;
}

// Files (behind auth, so fetched as blobs) ------------------------------------------------

export async function fetchBlob(url: string): Promise<Blob> {
  const response = await apiClient.get(url, { responseType: 'blob' });
  return response.data;
}

/** Download an authenticated file (PDF, CSV, ZIP) under the server's filename. */
export async function downloadFile(url: string, fallbackName: string): Promise<void> {
  const response = await apiClient.get(url, { responseType: 'blob' });
  const disposition = String(response.headers['content-disposition'] ?? '');
  const match = /filename="([^"]+)"/.exec(disposition);
  const link = document.createElement('a');
  const objectUrl = URL.createObjectURL(response.data as Blob);
  link.href = objectUrl;
  link.download = match?.[1] ?? fallbackName;
  link.click();
  URL.revokeObjectURL(objectUrl);
}

/**
 * Open an authenticated PDF in a new tab. The tab is opened straight away, inside the
 * click, so popup blockers allow it; the PDF is loaded into it once it has downloaded.
 */
export async function openPdf(url: string): Promise<void> {
  const tab = window.open('', '_blank');
  if (tab) {
    tab.opener = null;
  }
  try {
    const blob = await fetchBlob(url);
    const objectUrl = URL.createObjectURL(blob);
    if (tab) {
      tab.location.href = objectUrl;
    } else {
      window.open(objectUrl, '_blank', 'noopener,noreferrer');
    }
    // Give the new tab time to load before the URL is released.
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
  } catch (error) {
    tab?.close();
    throw error;
  }
}
