/**
 * Profile hooks
 * React Query hooks for profile data
 */

import { getErrorMessage } from '@educard/shared';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { Alert } from 'react-native';

import {
  getMyProfilePhoto,
  getUserProfile,
  updateProfile,
  type UpdateProfilePayload,
} from '@/api/profile';
import { getMediaUrl, QUERY_KEYS } from '@/constants/config';
import { useAuthStore } from '@/lib/auth-store';

/**
 * Hook to fetch current user's profile photo from attachments API. EduCard staff can read
 * theirs too (an EduCard admin sets it in the staff editor).
 */
export function useMyProfilePhoto() {
  const user = useAuthStore(state => state.user);
  const userId = user?.public_id;

  return useQuery({
    queryKey: QUERY_KEYS.profile.photo(userId ?? 'me'),
    queryFn: getMyProfilePhoto,
    staleTime: 1 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    enabled: !!userId,
  });
}

/**
 * Hook to fetch current user's full profile
 */
export function useUserProfile() {
  const user = useAuthStore(state => state.user);
  const userId = user?.public_id;

  return useQuery({
    queryKey: QUERY_KEYS.profile.detail(userId ?? 'me'),
    queryFn: getUserProfile,
    staleTime: 1 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    enabled: !!userId,
  });
}

/**
 * Hook to invalidate profile photo cache - call after uploading new photo
 */
export function useInvalidateProfilePhoto() {
  const queryClient = useQueryClient();
  const user = useAuthStore(state => state.user);
  const userId = user?.public_id;

  return useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: QUERY_KEYS.profile.photoAll,
    });
    if (userId) {
      void queryClient.refetchQueries({
        queryKey: QUERY_KEYS.profile.photo(userId),
      });
    }
  }, [queryClient, userId]);
}

/**
 * Hook to update user profile
 */
export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateProfilePayload) => updateProfile(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.profile.detailAll,
      });
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.profile.photoAll,
      });
    },
    onError: (error: Error) => {
      Alert.alert('Error', getErrorMessage(error, 'Failed to update profile'));
    },
  });
}

/**
 * Unified hook to get profile image URL.
 * No cache-bust param: backend serves signed URLs (R2/S3/GCS) whose signature
 * covers the query string, so appending ?v= would 403. Signed URLs rotate on
 * each fetch, which already busts the cache after an upload.
 */
export function useProfileImageUrl() {
  const { data: profilePhoto, isLoading, dataUpdatedAt } = useMyProfilePhoto();

  const profileImageUrl = useMemo(() => {
    return (
      getMediaUrl(profilePhoto?.thumbnail_url) ?? getMediaUrl(profilePhoto?.url)
    );
  }, [profilePhoto?.thumbnail_url, profilePhoto?.url]);

  // Full-size original, for enlarged views where the thumbnail looks soft.
  const fullImageUrl = useMemo(() => {
    return getMediaUrl(profilePhoto?.url) ?? profileImageUrl;
  }, [profilePhoto?.url, profileImageUrl]);

  return {
    profileImageUrl,
    fullImageUrl,
    serverUrl: profileImageUrl,
    isLoading,
    dataUpdatedAt,
  };
}
