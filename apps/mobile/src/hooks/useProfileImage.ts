/**
 * useProfileImage — choose a profile photo (camera or gallery), crop it to the ID card
 * frame and show it, then upload it with the crop only when savePhoto is called (the
 * "Add / Update picture" button). Render `cropModal` with the photo.
 */

import {
  API_ENDPOINTS,
  appendPhotoCrop,
  getErrorMessage,
  type PhotoCrop,
} from '@educard/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';

import { apiClient } from '@/api/client';
import type { FramedPhoto } from '@/components/common/FramedPhoto';
import { usePhotoCropper } from '@/hooks/usePhotoCropper';
import { useAuthStore } from '@/lib/auth-store';
import { ensureCameraPermission } from '@/lib/permissions';
import { QUERY_KEYS } from '@/constants/config';

// Big enough that the cropped face stays sharp, small enough to upload quickly.
const PICK_MAX_SIDE = 1600;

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

interface PendingPhoto {
  file: FormDataFile;
  crop: PhotoCrop;
}

interface UploadResponse {
  data?: {
    thumbnail_url?: string;
    original_url?: string;
  };
}

/**
 * Choose, crop and save a profile photo. localUri is shown in place of the saved photo
 * (the chosen one, then the just-saved one while the saved one reloads); framed holds the
 * chosen photo and its crop until savePhoto or discard; pending waits for savePhoto.
 */
export function useProfileImage({
  userPublicId,
  onSuccess,
  additionalInvalidateKeys,
}: UseProfileImageOptions) {
  const [isUploading, setIsUploading] = useState(false);
  const [localUri, setLocalUri] = useState<string | null>(null);
  const [framed, setFramed] = useState<FramedPhoto | null>(null);
  const [pending, setPending] = useState<PendingPhoto | null>(null);
  const { requestCrop, preparing, cropModal } = usePhotoCropper();
  const queryClient = useQueryClient();
  const user = useAuthStore(state => state.user);

  const invalidateProfilePhoto = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: QUERY_KEYS.profile.photoAll,
    });
    if (user?.public_id) {
      void queryClient.refetchQueries({
        queryKey: QUERY_KEYS.profile.photo(user.public_id),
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
            maxWidth: PICK_MAX_SIDE,
            maxHeight: PICK_MAX_SIDE,
            saveToPhotos: false,
          })
        : launchImageLibrary({
            mediaType: 'photo',
            quality: 0.8,
            maxWidth: PICK_MAX_SIDE,
            maxHeight: PICK_MAX_SIDE,
            selectionLimit: 1,
          });
    }

    /**
     * A picker failure (e.g. Android lost its activity before the permission prompt) is
     * shown so the user can try again; a cancelled crop keeps the current photo. The
     * picker's file:// uri is passed unchanged, as every other upload site does.
     */
    async function launchPicker(source: 'camera' | 'gallery') {
      let result;
      try {
        result = await pick(source);
      } catch (error) {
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
      const photo = await requestCrop(asset.uri);
      if (!photo) return;
      setPending({
        file: {
          uri: asset.uri,
          name: asset.fileName ?? asset.uri.split('/').pop() ?? 'photo.jpg',
          type: asset.type ?? 'image/jpeg',
        },
        crop: photo.crop,
      });
      setFramed(photo);
      setLocalUri(asset.uri);
    }
  }, [requestCrop]);

  /** Drop the chosen photo; the saved one shows again. */
  const discardPhoto = useCallback(() => {
    setPending(null);
    setFramed(null);
    setLocalUri(null);
  }, []);

  /**
   * Upload the chosen photo (the server checks the photo rules). On failure the chosen
   * photo stays, so another can be picked or this one tried again.
   */
  const savePhoto = useCallback(async () => {
    if (!pending) return;
    if (!userPublicId) {
      Alert.alert('Error', 'User data not loaded yet.');
      return;
    }
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', pending.file as unknown as Blob);
      formData.append('image_type', 'profile_photo');
      appendPhotoCrop(formData, pending.crop);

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
        pending.file.uri;

      setPending(null);
      invalidateProfilePhoto();
      onSuccess?.(imageUrl);
      Alert.alert('Success', 'Profile photo updated!');
    } catch (error) {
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
    /** True while the server frames a new pick, before the crop opens. */
    isPreparing: preparing,
    localUri,
    /** The chosen photo with its crop, for a preview of just the cropped part. */
    framedPhoto: localUri !== null && framed?.uri === localUri ? framed : null,
    cropModal,
    invalidateProfilePhoto,
  };
}
