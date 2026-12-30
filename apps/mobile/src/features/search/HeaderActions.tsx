/**
 * The right side of a home screen's gradient header: search, notifications, then the
 * profile button.
 */

import { StyleSheet, View } from 'react-native';

import { HeaderProfileButton } from '@/components/ui';
import { NotificationBellButton } from '@/features/notifications';

import { HeaderSearchButton } from './HeaderSearchButton';

export function HeaderActions() {
  return (
    <View style={styles.row}>
      <HeaderSearchButton />
      <NotificationBellButton />
      <HeaderProfileButton />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
