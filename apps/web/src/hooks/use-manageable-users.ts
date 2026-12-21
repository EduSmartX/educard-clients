/**
 * Hook for fetching manageable users (subordinates + self for teachers, all for admins).
 * Shared across features that need user selection filtered by role.
 *
 * Every page reads the list through this hook, so the cache entry for a filter always holds
 * the same parsed array (pages fetching it themselves stored other shapes under these keys).
 */

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { QUERY_KEYS } from '@/constants/app-config';

const MANAGEABLE_USERS_URL = '/users/profile/manageable-users/';
const STALE_TIME_MS = 5 * 60 * 1000;

export interface ManageableUser {
  public_id: string;
  full_name: string;
  email: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  gender?: string;
  employee_id?: string;
  role?: string;
  role_display?: string;
  organization_role?: string | { code: string; name: string };
}

interface ManageableUsersApiResponse {
  status?: string;
  message?: string;
  data?: { users?: ManageableUser[] } | ManageableUser[];
}

/** The users from any of the response shapes the endpoint has used. */
export function parseManageableUsers(
  resData: ManageableUsersApiResponse | ManageableUser[] | undefined
): ManageableUser[] {
  if (Array.isArray(resData)) {
    return resData;
  }
  if (resData?.data) {
    if (Array.isArray(resData.data)) {
      return resData.data;
    }
    if ('users' in resData.data && Array.isArray(resData.data.users)) {
      return resData.data.users;
    }
  }
  return [];
}

interface ManageableUsersOptions {
  /** Staff only (`is_staff=true`), for staff attendance and timesheets. */
  staffOnly?: boolean;
  enabled?: boolean;
}

export function useManageableUsers(
  role?: string,
  { staffOnly = false, enabled = true }: ManageableUsersOptions = {}
) {
  return useQuery<ManageableUser[]>({
    queryKey: QUERY_KEYS.users.manageable(role, staffOnly),
    queryFn: async () => {
      const response = await api.get<ManageableUsersApiResponse>(MANAGEABLE_USERS_URL, {
        params: { role: role || undefined, is_staff: staffOnly || undefined },
      });
      return parseManageableUsers(response.data);
    },
    staleTime: STALE_TIME_MS,
    enabled,
  });
}
