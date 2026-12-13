/**
 * An EduCard staff member's own profile picture (admins, agents and engineers): tap the
 * photo to take or choose one, read the photo rules, then "Add / Update picture" saves
 * it. The server checks every rule (one clear face, centred, facing the camera, good
 * light...) and says what to fix when a photo is refused. EduCard admins can still set
 * anyone's picture from the staff editor.
 */

import { API_ENDPOINTS, getErrorMessage } from '@educard/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity } from 'react-native';

import { apiClient } from '@/api/client';
import { ConfirmDialog, ProfilePhotoEditor } from '@/components/common';
import { PlatformDetailScreen, TONE_COLORS } from '@/features/platform';
import { platformStyles } from '@/features/platform/components/platform-styles';
import { useProfileImageUrl } from '@/hooks';
import { useAuthStore } from '@/lib/auth-store';

/** Staff lists show each person's picture, so they refresh after a change. */
const STAFF_KEY = ['platform', 'staff'] as const;
const PHOTO_KEY = ['profile-photo'] as const;

export default function MyPhotoScreen() {
  const user = useAuthStore(state => state.user);
  const queryClient = useQueryClient();
  const { profileImageUrl, fullImageUrl, isLoading } = useProfileImageUrl();
  const [removing, setRemoving] = useState(false);

  const remove = useMutation({
    mutationFn: () => apiClient.delete(API_ENDPOINTS.ATTACHMENTS.MY_PHOTO),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PHOTO_KEY });
      void queryClient.invalidateQueries({ queryKey: STAFF_KEY });
      setRemoving(false);
    },
    onError: error => {
      setRemoving(false);
      Alert.alert(
        'Could not remove the photo',
        getErrorMessage(error, 'Please try again.'),
      );
    },
  });

  const hasPhoto = !!profileImageUrl;
  const name = user?.full_name ?? user?.first_name ?? '';

  return (
    <PlatformDetailScreen
      title="Profile picture"
      subtitle="Shown on your EduCard profile"
      isLoading={isLoading}
      notFound={false}
      notFoundMessage=""
      onRefresh={() =>
        void queryClient.invalidateQueries({ queryKey: PHOTO_KEY })
      }
    >
      <ProfilePhotoEditor
        userPublicId={user?.public_id}
        name={name}
        savedUri={profileImageUrl}
        fullUri={fullImageUrl}
        size={120}
        bgColor={TONE_COLORS.violet.border}
        invalidateKeys={[STAFF_KEY]}
        caption={
          <>
            <Text style={platformStyles.title}>{name}</Text>
            <Text style={platformStyles.meta}>
              {hasPhoto ? 'Your current picture' : 'No picture yet'}
            </Text>
          </>
        }
        footer={
          hasPhoto ? (
            <TouchableOpacity
              style={[platformStyles.dangerButton, styles.remove]}
              disabled={remove.isPending}
              onPress={() => setRemoving(true)}
            >
              <Trash2 size={16} color={TONE_COLORS.rose.text} />
              <Text style={platformStyles.dangerButtonText}>
                Remove picture
              </Text>
            </TouchableOpacity>
          ) : null
        }
      />

      <ConfirmDialog
        visible={removing}
        title="Remove your picture?"
        message="Your initials show instead until you add a new one."
        confirmText="Remove"
        confirmVariant="danger"
        isLoading={remove.isPending}
        onCancel={() => setRemoving(false)}
        onConfirm={() => remove.mutate()}
      />
    </PlatformDetailScreen>
  );
}

const styles = StyleSheet.create({
  remove: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
  },
});
