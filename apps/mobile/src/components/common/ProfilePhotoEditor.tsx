/**
 * Changing a saved person's profile picture, the same on every screen: tap the photo to
 * take or choose one (it only shows here), read the photo rules, then "Add picture" /
 * "Update picture" uploads it. Nothing is uploaded until that button is pressed.
 *
 * Used for your own picture (every role except students) and on Edit Student / Edit
 * Teacher. New records pick their photo in the form instead and save it with the form.
 */

import { Upload } from 'lucide-react-native';
import { type ReactNode, useEffect } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { PhotoRules } from '@/components/common/PhotoRules';
import { ProfileAvatar } from '@/components/common/ProfileAvatar';
import { useProfileImage } from '@/hooks/useProfileImage';

const PRIMARY = '#7c3aed';

interface ProfilePhotoEditorProps {
  /** Whose picture: the user's public_id (not the teacher / student public_id). */
  userPublicId: string | undefined;
  name?: string;
  /** The saved picture (thumbnail) and its full-size original. */
  savedUri?: string | null;
  fullUri?: string | null;
  size?: number;
  bgColor?: string;
  /** Lists to refresh after a save (e.g. the teacher or student details). */
  invalidateKeys?: (readonly unknown[])[];
  /** Shown under the photo, e.g. the name and role. */
  caption?: ReactNode;
  /** Shown under the buttons, e.g. a remove button. */
  footer?: ReactNode;
}

/**
 * Once the saved picture changes (saved here, or removed), it shows instead of the photo
 * kept on screen after the last save; a photo still waiting to be saved stays. That effect
 * runs only when the saved picture changes.
 */
export function ProfilePhotoEditor({
  userPublicId,
  name,
  savedUri,
  fullUri,
  size = 110,
  bgColor,
  invalidateKeys,
  caption,
  footer,
}: Readonly<ProfilePhotoEditorProps>) {
  const {
    choosePhoto,
    savePhoto,
    discardPhoto,
    hasPendingPhoto,
    isUploading,
    isPreparing,
    localUri,
    framedPhoto,
    cropModal,
  } = useProfileImage({
    userPublicId,
    additionalInvalidateKeys: invalidateKeys,
  });

  useEffect(() => {
    if (!hasPendingPhoto) discardPhoto();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedUri]);

  const hasSaved = !!savedUri;
  const canSave = hasPendingPhoto && !isUploading;

  return (
    <View style={styles.wrap}>
      <View style={styles.card}>
        <ProfileAvatar
          name={name}
          imageUri={localUri ?? savedUri}
          framed={framedPhoto}
          fullImageUri={fullUri}
          size={size}
          bgColor={bgColor}
          onPress={choosePhoto}
          isUploading={isUploading || isPreparing}
        />
        {caption}
        <Text style={styles.hint}>
          {hasPendingPhoto
            ? 'New picture chosen. Save it below to update the profile.'
            : 'Tap the photo to take or choose a picture.'}
        </Text>
      </View>

      <PhotoRules />

      <TouchableOpacity
        style={[styles.button, !canSave && styles.disabled]}
        disabled={!canSave}
        onPress={() => void savePhoto()}
        accessibilityRole="button"
      >
        {isUploading ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Upload size={17} color="#fff" />
        )}
        <Text style={styles.buttonText}>
          {hasSaved ? 'Update picture' : 'Add picture'}
        </Text>
      </TouchableOpacity>
      {hasPendingPhoto && !isUploading ? (
        <TouchableOpacity onPress={discardPhoto} style={styles.cancel}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      ) : null}

      {footer}
      {cropModal}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  card: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 20,
    paddingHorizontal: 14,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  hint: { fontSize: 12, color: '#64748b', textAlign: 'center' },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 10,
    backgroundColor: PRIMARY,
  },
  buttonText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  disabled: { opacity: 0.5 },
  cancel: { alignSelf: 'center', paddingVertical: 4, paddingHorizontal: 12 },
  cancelText: { fontSize: 13, fontWeight: '600', color: '#64748b' },
});
