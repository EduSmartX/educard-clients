import {
  NOTIFICATION_TEXT,
  notificationTime,
  notificationTimeLabel,
  type NotificationItem,
} from '@educard/shared';
import { Trash2 } from 'lucide-react-native';
import { memo } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';

import { NotificationIcon } from './NotificationIcon';

interface NotificationRowProps {
  item: NotificationItem;
  highlighted?: boolean;
  onOpen: (item: NotificationItem) => void;
  onToggleRead: (item: NotificationItem) => void;
  onDelete: (item: NotificationItem) => void;
}

function DeleteAction() {
  return (
    <View style={styles.deleteAction}>
      <Trash2 size={20} color="#ffffff" />
      <Text style={styles.deleteText}>{NOTIFICATION_TEXT.DELETE}</Text>
    </View>
  );
}

/**
 * One inbox entry: tap opens it, swipe left deletes it (Undo comes as a toast), and a long
 * press offers mark read / unread and delete (also as screen-reader actions).
 */
function NotificationRowComponent({
  item,
  highlighted = false,
  onOpen,
  onToggleRead,
  onDelete,
}: Readonly<NotificationRowProps>) {
  const toggleLabel = item.read
    ? NOTIFICATION_TEXT.MARK_UNREAD
    : NOTIFICATION_TEXT.MARK_READ;

  const showActions = () =>
    Alert.alert(item.title, undefined, [
      { text: toggleLabel, onPress: () => onToggleRead(item) },
      {
        text: NOTIFICATION_TEXT.DELETE,
        style: 'destructive',
        onPress: () => onDelete(item),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);

  return (
    <ReanimatedSwipeable
      friction={2}
      rightThreshold={60}
      overshootRight={false}
      renderRightActions={() => <DeleteAction />}
      onSwipeableOpen={() => onDelete(item)}
    >
      <Pressable
        onPress={() => onOpen(item)}
        onLongPress={showActions}
        accessibilityRole="button"
        accessibilityLabel={`${item.read ? '' : 'Unread. '}${item.title}. ${notificationTimeLabel(item.created_at)}`}
        accessibilityHint={item.body}
        accessibilityActions={[
          { name: 'toggleRead', label: toggleLabel },
          { name: 'delete', label: NOTIFICATION_TEXT.DELETE },
        ]}
        onAccessibilityAction={event => {
          if (event.nativeEvent.actionName === 'toggleRead') {
            onToggleRead(item);
          } else if (event.nativeEvent.actionName === 'delete') {
            onDelete(item);
          }
        }}
        style={({ pressed }) => [
          styles.row,
          !item.read && styles.unread,
          highlighted && styles.highlighted,
          pressed && styles.pressed,
        ]}
      >
        <NotificationIcon category={item.category} />
        <View style={styles.text}>
          <View style={styles.titleRow}>
            <Text
              style={[styles.title, !item.read && styles.titleUnread]}
              numberOfLines={2}
            >
              {item.title}
            </Text>
            <Text style={styles.time}>{notificationTime(item.created_at)}</Text>
          </View>
          {!!item.body && (
            <Text style={styles.body} numberOfLines={2}>
              {item.body}
            </Text>
          )}
        </View>
        {!item.read && <View style={styles.dot} />}
      </Pressable>
    </ReanimatedSwipeable>
  );
}

export const NotificationRow = memo(NotificationRowComponent);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#ffffff',
  },
  unread: { backgroundColor: '#f5f3ff' },
  highlighted: { borderLeftWidth: 3, borderLeftColor: '#7c3aed' },
  pressed: { opacity: 0.85 },
  text: { flex: 1, minWidth: 0 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1, fontSize: 15, fontWeight: '500', color: '#0f172a' },
  titleUnread: { fontWeight: '700' },
  time: { fontSize: 12, color: '#94a3b8', marginTop: 2 },
  body: { fontSize: 14, color: '#475569', marginTop: 3, lineHeight: 19 },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#7c3aed',
    marginTop: 6,
  },
  deleteAction: {
    width: 96,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e11d48',
    gap: 4,
  },
  deleteText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
});
