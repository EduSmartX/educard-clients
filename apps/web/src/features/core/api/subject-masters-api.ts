import apiClient from '@/lib/api';
import type { ApiListResponse } from '@/lib/utils/api-response-handler';

export interface SubjectMaster {
  id: number;
  name: string;
  code: string;
  description: string | null;
}

export interface FetchSubjectMastersParams {
  search?: string;
  ordering?: string;
  page?: number;
  page_size?: number;
}

/** A plain (non-paginated) list is wrapped as a single-page ApiListResponse. */
export async function fetchSubjectMasters(
  params: FetchSubjectMastersParams = {}
): Promise<ApiListResponse<SubjectMaster>> {
  const response = await apiClient.get<ApiListResponse<SubjectMaster> | SubjectMaster[]>(
    '/core/subjects/',
    { params: { page_size: 100, ...params } }
  );

  if (Array.isArray(response.data)) {
    return {
      success: true,
      message: 'Subject masters retrieved successfully',
      data: response.data,
      pagination: {
        current_page: 1,
        total_pages: 1,
        count: response.data.length,
        page_size: response.data.length,
        has_next: false,
        has_previous: false,
        next_page: null,
        previous_page: null,
      },
      code: 200,
    };
  }

  return response.data;
}
