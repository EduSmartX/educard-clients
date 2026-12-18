/**
 * Shared API - Global search. The school portal and the platform console each have
 * their own endpoint; both return the same grouped shape.
 */

import type { AxiosInstance } from "axios";
import { API_ENDPOINTS } from "../constants/api-endpoints";
import {
  SearchExperience,
  type SearchExperienceValue,
} from "../constants/search-constants";
import type { ApiDetailResponse } from "../types/common";
import type { SearchParams, SearchResponse } from "../types/search";

const ENDPOINTS: Record<SearchExperienceValue, string> = {
  [SearchExperience.SCHOOL]: API_ENDPOINTS.SEARCH.SCHOOL,
  [SearchExperience.PLATFORM]: API_ENDPOINTS.SEARCH.PLATFORM,
};

/** Query params without empty values (and `refresh` only when asked for). */
function toParams(params: SearchParams) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== "" && value !== false,
    ),
  );
}

export function createSearchApi(client: AxiosInstance) {
  async function search(
    experience: SearchExperienceValue,
    params: SearchParams,
    signal?: AbortSignal,
  ): Promise<SearchResponse> {
    const response = await client.get<ApiDetailResponse<SearchResponse>>(
      ENDPOINTS[experience],
      { params: toParams(params), signal },
    );
    return response.data.data;
  }

  return {
    search,
    school: (params: SearchParams, signal?: AbortSignal) =>
      search(SearchExperience.SCHOOL, params, signal),
    platform: (params: SearchParams, signal?: AbortSignal) =>
      search(SearchExperience.PLATFORM, params, signal),
  };
}

export type SearchApi = ReturnType<typeof createSearchApi>;
