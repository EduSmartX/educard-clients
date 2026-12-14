/**
 * EduCard platform console API for the mobile app. The requests, cache keys, refresh
 * rules and invalidations all come from @educard/shared, the same as the web console.
 */

import {
  createPlatformApi,
  createPlatformMutations,
  createPlatformQueries,
  createPlatformStoreApi,
} from '@educard/shared';

import { apiClient } from '@/api/client';
import { nativeLoginEncryptor } from '@/lib/login-encryptor';

export const platformApi = createPlatformApi(apiClient, nativeLoginEncryptor);
export const platformStoreApi = createPlatformStoreApi(apiClient);

export const platformQueries = createPlatformQueries(
  platformApi,
  platformStoreApi,
);
export const platformMutations = createPlatformMutations(
  platformApi,
  platformStoreApi,
);
