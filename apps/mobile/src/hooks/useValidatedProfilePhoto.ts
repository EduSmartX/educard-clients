/**
 * Photo state for the create student/teacher screens.
 *
 * The record does not exist yet when the photo is picked, so the photo is checked with the
 * server straight away, on the crop chosen for it (one clear, centred face; not blurry; not
 * an ID card or document). A rejected photo is cleared and the reason is shown, instead of
 * only failing after the record has been created.
 */

import { getErrorMessage } from '@educard/shared';
import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';

import type { FramedPhoto } from '@/components/common/FramedPhoto';
import { uploadProfilePhoto, validateProfilePhoto } from '@/features/core';

/**
 * isPreparingPhoto is true while the server frames a new pick, before the crop opens. Only
 * the latest pick may clear the photo, if an older check finishes late.
 */
export function useValidatedProfilePhoto() {
  const [photo, setPhoto] = useState<FramedPhoto | null>(null);
  const [isCheckingPhoto, setIsCheckingPhoto] = useState(false);
  const [isPreparingPhoto, setIsPreparingPhoto] = useState(false);
  const latestPick = useRef(0);

  const onPhotoSelected = useCallback(async (picked: FramedPhoto | null) => {
    const pick = ++latestPick.current;
    setPhoto(picked);
    if (!picked) {
      setIsCheckingPhoto(false);
      return;
    }
    setIsCheckingPhoto(true);
    try {
      await validateProfilePhoto(picked.uri, picked.crop);
    } catch (error) {
      if (pick === latestPick.current) {
        setPhoto(null);
        Alert.alert(
          'Photo Not Accepted',
          getErrorMessage(
            error,
            'This photo cannot be used. Please try another.',
          ),
        );
      }
    } finally {
      if (pick === latestPick.current) setIsCheckingPhoto(false);
    }
  }, []);

  /** Upload after the record is created; tell the user if the server still rejects it. */
  const uploadAfterCreate = useCallback(
    (userPublicId: string, entityLabel: string) => {
      if (!photo) return;
      uploadProfilePhoto(
        userPublicId,
        photo.uri,
        'photo.jpg',
        photo.crop,
      ).catch(error => {
        Alert.alert(
          'Photo Not Saved',
          `${entityLabel} created, but the photo was not saved: ${getErrorMessage(
            error,
            'upload failed.',
          )} You can upload it later from their profile.`,
        );
      });
    },
    [photo],
  );

  return {
    photo,
    photoUri: photo?.uri ?? null,
    isCheckingPhoto: isCheckingPhoto || isPreparingPhoto,
    onPhotoSelected,
    onPhotoPreparingChange: setIsPreparingPhoto,
    uploadAfterCreate,
  };
}
