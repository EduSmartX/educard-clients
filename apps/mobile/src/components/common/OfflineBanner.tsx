import { onlineManager } from '@tanstack/react-query';
import { WifiOff } from 'lucide-react-native';
import React, { useSyncExternalStore } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const BANNER_HEIGHT = 28;

const subscribe = (onChange: () => void) => onlineManager.subscribe(onChange);
const isOnline = () => onlineManager.isOnline();

/**
 * A strip across the top while the phone is offline. The app below moves down by the
 * strip's height and keeps its own status-bar padding, which the strip covers, so screens
 * need no change and pop-ups (separate windows) are unaffected.
 */
export function OfflineBanner({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const online = useSyncExternalStore(subscribe, isOnline);
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <View style={[styles.root, !online && styles.shifted]}>{children}</View>
      {!online && (
        <View
          style={[
            styles.banner,
            { paddingTop: insets.top, height: insets.top + BANNER_HEIGHT },
          ]}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <WifiOff size={14} color="#fbbf24" />
          <Text style={styles.text} numberOfLines={1}>
            You're offline. Changes can't be saved.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  shifted: { marginTop: BANNER_HEIGHT },
  banner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    backgroundColor: '#1e293b',
  },
  text: { color: '#f8fafc', fontSize: 13, fontWeight: '600' },
});
