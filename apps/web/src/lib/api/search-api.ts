/**
 * Global search bound to the web client. Requests and query rules live in
 * @educard/shared, so web and mobile send the same calls and share cache keys.
 */
import { createSearchApi, createSearchQueries } from '@educard/shared';
import apiClient from '../api';

export const searchApi = createSearchApi(apiClient);
export const searchQueries = createSearchQueries(searchApi);
