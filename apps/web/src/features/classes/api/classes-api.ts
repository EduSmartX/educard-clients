/**
 * Classes API
 * All API calls for class CRUD operations, through the shared classes API.
 */

import { createClassesApi, withWholeList, type ApiScope } from '@educard/shared';
import api from '@/lib/api';
import { isAdminUser } from '@/lib/utils/auth-utils';
import type {
  Class,
  CreateClassPayload,
  UpdateClassPayload,
  FetchClassesParams,
  ClassesResponse,
  ClassResponse,
  ClassBulkUploadResponse,
  PaginatedResponse,
} from '../types';

export const classesApi = createClassesApi(api);

/** Reads use the employee endpoint for non-admins; writes always use admin. */
function readScope(): ApiScope {
  return isAdminUser() ? 'admin' : 'employee';
}

/** Class list; a page_size above 100 returns every class (withWholeList). */
export function fetchClasses(params: FetchClassesParams = {}): Promise<PaginatedResponse<Class>> {
  return withWholeList(params, fetchClassesPage);
}

async function fetchClassesPage(params: FetchClassesParams): Promise<PaginatedResponse<Class>> {
  const scope = readScope();

  // Add is_deleted=false by default if not explicitly provided
  const queryParams = {
    is_deleted: false,
    ...params,
  };

  const body = await classesApi.list<ClassesResponse>(scope, queryParams);

  // Transform the response to match our PaginatedResponse structure
  return {
    data: body.data,
    pagination: body.pagination,
  };
}

export async function fetchClass(publicId: string, isDeleted = false): Promise<Class> {
  const scope = readScope();
  const params = isDeleted ? { is_deleted: 'true' } : {};
  const body = await classesApi.get<ClassResponse>(scope, publicId, params);

  // Ensure we return valid data or throw an error
  if (!body.data) {
    throw new Error('Class data not found');
  }

  return body.data;
}

export async function createClass(
  data: CreateClassPayload,
  forceCreate?: boolean
): Promise<ClassResponse> {
  const params = forceCreate ? { force_create: 'true' } : {};
  return classesApi.create<ClassResponse>(data, params);
}

export async function updateClass(
  publicId: string,
  data: UpdateClassPayload
): Promise<ClassResponse> {
  return classesApi.replace<ClassResponse>(publicId, data);
}

export async function deleteClass(publicId: string): Promise<ClassResponse> {
  return classesApi.remove<ClassResponse>(publicId);
}

export async function reactivateClass(publicId: string): Promise<ClassResponse> {
  return classesApi.activate<ClassResponse>(publicId);
}

export async function bulkUploadClasses(file: File): Promise<ClassBulkUploadResponse['data']> {
  const formData = new FormData();
  formData.append('file', file);
  const body = await classesApi.bulkUpload<ClassBulkUploadResponse>(formData);
  return body.data;
}
