/**
 * useProfileImage — choose a profile photo (camera or gallery) and show it, then upload it
 * only when savePhoto is called (the "Add / Update picture" button). Picking alone never
 * calls the API.
 */

import { API_ENDPOINTS, getErrorMessage } from '@educard/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';

import { apiClient } from '@/api/client';
import { useAuthStore } from '@/lib/auth-store';
import { ensureCameraPermission } from '@/lib/permissions';

interface UseProfileImageOptions {
  /** The user's public_id (not teacher/student public_id) */
  userPublicId: string | undefined;
  /** Called after successful upload with the new image URL */
  onSuccess?: (imageUrl: string) => void;
  /** Additional query keys to invalidate after upload (e.g., teacher/student details) */
  additionalInvalidateKeys?: (readonly unknown[])[];
}

interface FormDataFile {
  uri: string;
  name: string;
  type: string;
}

interface UploadResponse {
  data?: {
    thumbnail_url?: string;
    original_url?: string;
  };
}

export function useProfileImage({
  userPublicId,
  onSuccess,
  additionalInvalidateKeys,
}: UseProfileImageOptions) {
  const [isUploading, setIsUploading] = useState(false);
  // The photo shown in place of the saved one: the chosen photo, then the just-saved one.
  const [localUri, setLocalUri] = useState<string | null>(null);
  // The chosen photo waiting for savePhoto.
  const [pending, setPending] = useState<FormDataFile | null>(null);
  const queryClient = useQueryClient();
  const user = useAuthStore(state => state.user);

  const invalidateProfilePhoto = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ['profile-photo'] });
    if (user?.public_id) {
      void queryClient.refetchQueries({
        queryKey: ['profile-photo', user.public_id],
      });
    }
    if (additionalInvalidateKeys) {
      for (const key of additionalInvalidateKeys) {
        void queryClient.invalidateQueries({ queryKey: key });
      }
    }
  }, [queryClient, user?.public_id, additionalInvalidateKeys]);

  /** Take or choose a photo and show it; nothing is uploaded until savePhoto. */
  const choosePhoto = useCallback(() => {
    Alert.alert('Profile Photo', 'Choose an option', [
      { text: 'Take Photo', onPress: () => void launchPicker('camera') },
      {
        text: 'Choose from Gallery',
        onPress: () => void launchPicker('gallery'),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);

    async function pick(source: 'camera' | 'gallery') {
      if (source === 'camera' && !(await ensureCameraPermission())) {
        return null;
      }
      return source === 'camera'
        ? launchCamera({
            mediaType: 'photo',
            quality: 0.8,
            maxWidth: 1024,
            maxHeight: 1024,
            saveToPhotos: false,
          })
        : launchImageLibrary({
            mediaType: 'photo',
            quality: 0.8,
            maxWidth: 1024,
            maxHeight: 1024,
            selectionLimit: 1,
          });
    }

    async function launchPicker(source: 'camera' | 'gallery') {
      let result;
      try {
        result = await pick(source);
      } catch (error) {
        // e.g. Android lost its activity before the permission prompt: say so, and the
        // user can simply try again.
        Alert.alert(
          'Could not open the camera or gallery',
          getErrorMessage(error, 'Please try again.'),
        );
        return;
      }

      if (!result || result.didCancel) return;
      if (result.errorCode) {
        Alert.alert(
          'Permission Required',
          result.errorMessage ??
            'Camera and gallery permissions are needed to update your photo.',
        );
        return;
      }

      const asset = result.assets?.[0];
      if (!asset?.uri) return;
      // Pass the picker's file:// uri unchanged, as every other upload site does.
      setPending({
        uri: asset.uri,
        name: asset.fileName ?? asset.uri.split('/').pop() ?? 'photo.jpg',
        type: asset.type ?? 'image/jpeg',
      });
      setLocalUri(asset.uri);
    }
  }, []);

  /** Drop the chosen photo; the saved one shows again. */
  const discardPhoto = useCallback(() => {
    setPending(null);
    setLocalUri(null);
  }, []);

  /** Upload the chosen photo (the server checks the photo rules). */
  const savePhoto = useCallback(async () => {
    if (!pending) return;
    if (!userPublicId) {
      Alert.alert('Error', 'User data not loaded yet.');
      return;
    }
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', pending as unknown as Blob);
      formData.append('image_type', 'profile_photo');

      const isSelfUpload = userPublicId === user?.public_id;
      const uploadUrl = isSelfUpload
        ? API_ENDPOINTS.ATTACHMENTS.MY_PHOTO_UPLOAD
        : API_ENDPOINTS.ATTACHMENTS.USER_PHOTO_UPLOAD(userPublicId);

      const response = await apiClient.post<UploadResponse>(
        uploadUrl,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 60000,
        },
      );

      const imageUrl =
        response.data?.data?.thumbnail_url ??
        response.data?.data?.original_url ??
        pending.uri;

      // Keep showing the new photo (localUri) while the saved one reloads.
      setPending(null);
      invalidateProfilePhoto();
      onSuccess?.(imageUrl);
      Alert.alert('Success', 'Profile photo updated!');
    } catch (error) {
      // The chosen photo stays, so another can be picked or this one tried again.
      Alert.alert(
        'Upload Failed',
        getErrorMessage(error, 'Failed to upload photo.'),
      );
    } finally {
      setIsUploading(false);
    }
  }, [
    pending,
    userPublicId,
    onSuccess,
    invalidateProfilePhoto,
    user?.public_id,
  ]);

  return {
    choosePhoto,
    savePhoto,
    discardPhoto,
    hasPendingPhoto: pending !== null,
    isUploading,
    localUri,
    invalidateProfilePhoto,
  };
}
