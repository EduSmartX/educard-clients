/**
 * Bell for a home screen's gradient header: unread badge, opens the inbox.
 */

import { NOTIFICATION_TEXT, notificationBadgeText } from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import { Bell } from 'lucide-react-native';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import type { SharedStackNavigation } from '@/navigation/types';

import { useUnreadCount } from '../hooks';

export function NotificationBellButton() {
  const navigation = useNavigation<SharedStackNavigation>();
  const { data: count = 0 } = useUnreadCount();
  const badge = notificationBadgeText(count);
  return (
    <TouchableOpacity
      style={styles.button}
      onPress={() => navigation.navigate('Notifications', undefined)}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={
        count
          ? `${NOTIFICATION_TEXT.TITLE}, ${count} unread`
          : NOTIFICATION_TEXT.TITLE
      }
    >
      <Bell size={20} color="#ffffff" />
      {!!badge && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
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
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ef4444',
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  badgeText: { fontSize: 10, fontWeight: '700', color: '#ffffff' },
});
