/**
 * HeaderProfileButton — the signed-in user's photo (or first initial) at the top right
 * of a gradient header; tapping it opens Settings. Used by every role's home screens.
 */

import {
  useNavigation,
  type NavigationProp,
  type ParamListBase,
} from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { useProfileImageUrl } from '@/hooks/useProfile';
import { useAuthStore } from '@/lib/auth-store';

/** A new picture gets a fresh try after a failed one. */
export function HeaderProfileButton({
  onPress,
}: Readonly<{ onPress?: () => void }>) {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const user = useAuthStore(state => state.user);
  const { profileImageUrl } = useProfileImageUrl();
  const [imgError, setImgError] = useState(false);
  useEffect(() => setImgError(false), [profileImageUrl]);

  return (
    <TouchableOpacity
      style={styles.button}
      onPress={onPress ?? (() => navigation.navigate('Settings'))}
      activeOpacity={0.8}
      accessibilityLabel="Profile and settings"
    >
      {profileImageUrl && !imgError ? (
        <Image
          source={{ uri: profileImageUrl }}
          style={styles.image}
          resizeMode="cover"
          onError={() => setImgError(true)}
        />
      ) : (
        <View style={styles.fallback}>
          <Text style={styles.fallbackText}>
            {(user?.full_name || user?.email || '?').charAt(0).toUpperCase()}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 42,
    height: 42,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  image: { width: 42, height: 42, borderRadius: 14 },
  fallback: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  fallbackText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
