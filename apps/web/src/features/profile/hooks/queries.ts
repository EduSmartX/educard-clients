/**
 * Profile Queries
 * React Query hooks for fetching profile data
 */

import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/constants';
import { EDUCARD_ROLES } from '@educard/shared';
import { useAuth } from '@/hooks/use-auth';
import { getUserProfile, getMyProfilePhoto } from '../api/profile-api';

/**
 * Hook to fetch user profile
 */
export function useUserProfile() {
  return useQuery({
    queryKey: QUERY_KEYS.profile.me,
    queryFn: () => getUserProfile(),
    select: (data) => data.data,
  });
}

/**
 * Hook to fetch current user's profile photo (a school-user endpoint: EduCard staff have none)
 */
export function useMyProfilePhoto() {
  const { user } = useAuth();

  return useQuery({
    queryKey: QUERY_KEYS.profile.photo,
    queryFn: () => getMyProfilePhoto(),
    select: (data) => data.data,
    enabled: !user?.force_password_reset && !EDUCARD_ROLES.includes(user?.role ?? ''),
  });
}
