/**
 * The platform console's API (schools, staff, masters, complaints and the store),
 * bound to the web client. The requests themselves live in @educard/shared, so the
 * web console and the mobile app send exactly the same calls.
 */
import apiClient from '@/lib/api';
import { webLoginEncryptor } from '@/lib/login-encryptor';
import { createPlatformApi, createPlatformStoreApi } from '@educard/shared';

export type {
  CategoryPayload,
  LineActionPayload,
  ListParams,
  MasterPayload,
  OrderAction,
  PlatformShipmentEventPayload as ShipmentEventPayload,
  SchoolResource,
  StarterPayload,
} from '@educard/shared';

export const platformApi = createPlatformApi(apiClient, webLoginEncryptor);
export const platformStoreApi = createPlatformStoreApi(apiClient);

export const { fetchStarterHtml, previewDesign } = platformStoreApi;
