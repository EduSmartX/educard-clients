import {
  NOTIFICATION_TEXT,
  notificationTime,
  notificationTimeLabel,
  type NotificationItem,
} from '@educard/shared';
import { Check, Trash2 } from 'lucide-react-native';
import { memo } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';

import { NotificationIcon } from './NotificationIcon';

interface NotificationRowProps {
  item: NotificationItem;
  /** The category's name, shown as a chip on unread entries. */
  categoryLabel?: string;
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
  categoryLabel,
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
      containerStyle={styles.swipe}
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
        accessibilityLabel={`${item.read ? '' : 'Unread. '}${
          item.title
        }. ${notificationTimeLabel(item.created_at)}`}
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
      >
        {({ pressed }) => (
          <View
            style={[
              styles.card,
              !item.read && styles.unread,
              highlighted && styles.highlighted,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.iconColumn}>
              <NotificationIcon category={item.category} />
              {!item.read && <View style={styles.dot} />}
            </View>
            <View style={styles.text}>
              <View style={styles.titleRow}>
                <Text
                  style={[styles.title, !item.read && styles.titleUnread]}
                  numberOfLines={2}
                >
                  {item.title}
                </Text>
                <Text style={styles.time}>
                  {notificationTime(item.created_at)}
                </Text>
              </View>
              {!!bodyText(item) && (
                <Text style={styles.body} numberOfLines={2}>
                  {bodyText(item)}
                </Text>
              )}
              {!item.read && categoryLabel ? (
                <View style={styles.chip}>
                  <Text style={styles.chipText}>{categoryLabel}</Text>
                </View>
              ) : null}
            </View>
            {item.read ? (
              <Check size={16} color="#94a3b8" style={styles.readTick} />
            ) : null}
          </View>
        )}
      </Pressable>
    </ReanimatedSwipeable>
  );
}

export const NotificationRow = memo(NotificationRowComponent);

/**
 * The line under the title. Lock-screen text names no one, so entries about a person
 * (e.g. a new staff account) say "Open to see who."; inside the app their role and name
 * (sent in `data`) are shown instead: "Teacher: Ramesh Sharma".
 */
function bodyText(item: NotificationItem): string {
  const name = typeof item.data?.name === 'string' ? item.data.name : '';
  const role =
    typeof item.data?.role_label === 'string' ? item.data.role_label : '';
  if (name && role) {
    return `${role}: ${name}`;
  }
  return item.body;
}

const styles = StyleSheet.create({
  swipe: { marginHorizontal: 16, borderRadius: 16 },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  unread: { backgroundColor: '#eef2ff', borderColor: '#c7d2fe' },
  highlighted: { borderColor: '#7c3aed', borderWidth: 2 },
  pressed: { opacity: 0.85 },
  iconColumn: { alignItems: 'center', gap: 8 },
  text: { flex: 1, minWidth: 0 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1, fontSize: 16, fontWeight: '600', color: '#0f172a' },
  titleUnread: { fontWeight: '700' },
  time: { fontSize: 13, color: '#64748b', marginTop: 2 },
  body: { fontSize: 14, color: '#475569', marginTop: 4, lineHeight: 20 },
  chip: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  chipText: { fontSize: 13, fontWeight: '500', color: '#334155' },
  readTick: { position: 'absolute', right: 14, bottom: 14 },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#7c3aed',
  },
  deleteAction: {
    width: 96,
    marginLeft: 8,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e11d48',
    gap: 4,
  },
  deleteText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
});
