/**
 * Global search bound to the mobile client. Requests and query rules come from
 * @educard/shared, the same as the web header and console search.
 */

import { createSearchApi, createSearchQueries } from '@educard/shared';

import { apiClient } from '@/api/client';

export const searchApi = createSearchApi(apiClient);
export const searchQueries = createSearchQueries(searchApi);
