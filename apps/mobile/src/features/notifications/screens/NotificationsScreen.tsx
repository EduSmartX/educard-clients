/**
 * Notifications — shared-stack "Notifications". The inbox: All / Unread, category chips,
 * entries grouped by day, pull to refresh, endless scroll, swipe to delete (with Undo),
 * mark all read and clear read. `openId` (a tapped push with no screen of its own) is
 * highlighted.
 */

import {
  flattenNotificationPages,
  getRoleGradient,
  groupNotifications,
  NOTIFICATION_TEXT,
  type NotificationItem,
  type NotificationStatusFilter,
} from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { Bell, CheckCheck, Settings } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  EmptyState,
  ErrorState,
  ListFooter,
  LoadingState,
} from '@/components/common/ListStates';
import { ScreenHeader, SegmentedSelector } from '@/components/ui';
import { useAuthStore } from '@/lib/auth-store';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';
import { layoutStyles } from '@/styles';

import { NotificationRow } from '../components/NotificationRow';
import { PushPermissionCard } from '../components/PushPermissionCard';
import {
  useNotificationActions,
  useNotificationList,
  usePushPreferences,
  useUnreadCount,
} from '../hooks';
import {
  goToNotificationRoute,
  resolveNotificationRoute,
} from '../notification-targets';

const PRIMARY = '#7c3aed';

function Separator() {
  return <View style={styles.separator} />;
}

const STATUS_OPTIONS = [
  { value: 'all', label: NOTIFICATION_TEXT.ALL },
  { value: 'unread', label: NOTIFICATION_TEXT.UNREAD },
] as const;

export default function NotificationsScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const route = useRoute<RouteProp<SharedStackParamList, 'Notifications'>>();
  const role = useAuthStore(state => state.user?.role);
  const [status, setStatus] = useState<NotificationStatusFilter>('all');
  const [category, setCategory] = useState('');
  const [highlightId, setHighlightId] = useState(route.params?.openId ?? null);

  const filters = useMemo(
    () => ({ status, category: category || undefined }),
    [status, category],
  );
  const list = useNotificationList(filters);
  const { data: unread = 0 } = useUnreadCount();
  const { data: preferences } = usePushPreferences();
  const { markRead, markUnread, markAllRead, remove, clearRead } =
    useNotificationActions();

  const items = flattenNotificationPages(list.data);
  const sections = groupNotifications(items).map(group => ({
    key: group.key,
    title: group.label,
    data: group.items,
  }));
  const categories = preferences?.categories ?? [];
  const hasRead = items.some(item => item.read);

  const handleOpen = useCallback(
    (item: NotificationItem) => {
      if (!item.read) {
        markRead.mutate(item);
      }
      const destination = resolveNotificationRoute(item, role);
      if (destination) {
        goToNotificationRoute(navigation, destination);
      } else {
        setHighlightId(item.id);
      }
    },
    [markRead, navigation, role],
  );

  const toggleRead = useCallback(
    (item: NotificationItem) =>
      item.read ? markUnread.mutate(item) : markRead.mutate(item),
    [markRead, markUnread],
  );

  const handleDelete = useCallback(
    (item: NotificationItem) => remove.mutate(item),
    [remove],
  );

  const headerRight = (
    <View style={styles.headerActions}>
      {unread > 0 && (
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => markAllRead.mutate(category || undefined)}
          accessibilityRole="button"
          accessibilityLabel={NOTIFICATION_TEXT.MARK_ALL_READ}
        >
          <CheckCheck size={20} color="#ffffff" />
        </TouchableOpacity>
      )}
      <TouchableOpacity
        style={styles.headerButton}
        onPress={() => navigation.navigate('NotificationSettings')}
        accessibilityRole="button"
        accessibilityLabel={NOTIFICATION_TEXT.SETTINGS_TITLE}
      >
        <Settings size={20} color="#ffffff" />
      </TouchableOpacity>
    </View>
  );

  const filtersBar = (
    <View>
      <PushPermissionCard />
      <View style={styles.filters}>
        <SegmentedSelector
          options={STATUS_OPTIONS}
          value={status}
          onChange={value => setStatus(value)}
        />
        {categories.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
          >
            {[{ key: '', label: 'All categories' }, ...categories].map(each => {
              const active = each.key === category;
              return (
                <TouchableOpacity
                  key={each.key || 'all'}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setCategory(each.key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                  >
                    {each.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </View>
    </View>
  );

  let body: React.ReactNode;
  if (list.isLoading) {
    body = <LoadingState color={PRIMARY} />;
  } else if (list.isError) {
    body = (
      <ErrorState
        message={NOTIFICATION_TEXT.LOAD_ERROR}
        onRetry={() => void list.refetch()}
      />
    );
  } else {
    body = (
      <SectionList
        sections={sections}
        keyExtractor={item => item.id}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={filtersBar}
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionTitle}>{section.title}</Text>
        )}
        renderItem={({ item }) => (
          <NotificationRow
            item={item}
            highlighted={item.id === highlightId}
            onOpen={handleOpen}
            onToggleRead={toggleRead}
            onDelete={handleDelete}
          />
        )}
        ItemSeparatorComponent={Separator}
        ListEmptyComponent={
          <EmptyState
            icon={<Bell size={44} color="#c4b5fd" />}
            message={
              status === 'unread'
                ? NOTIFICATION_TEXT.EMPTY_UNREAD
                : NOTIFICATION_TEXT.EMPTY_ALL
            }
          />
        }
        ListFooterComponent={
          <View>
            <ListFooter isLoading={list.isFetchingNextPage} color={PRIMARY} />
            {hasRead && (
              <TouchableOpacity
                style={styles.clearRead}
                onPress={() => clearRead.mutate()}
                accessibilityRole="button"
              >
                <Text style={styles.clearReadText}>
                  {NOTIFICATION_TEXT.CLEAR_READ}
                </Text>
              </TouchableOpacity>
            )}
            {items.length > 0 && (
              <Text style={styles.retention}>
                {NOTIFICATION_TEXT.RETENTION}
              </Text>
            )}
          </View>
        }
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (list.hasNextPage && !list.isFetchingNextPage) {
            void list.fetchNextPage();
          }
        }}
        refreshControl={
          <RefreshControl
            refreshing={list.isRefetching && !list.isFetchingNextPage}
            onRefresh={() => void list.refetch()}
            tintColor={PRIMARY}
          />
        }
        contentContainerStyle={styles.listContent}
      />
    );
  }

  return (
    <View style={layoutStyles.screen}>
      <ScreenHeader
        title={NOTIFICATION_TEXT.TITLE}
        subtitle={unread > 0 ? `${unread} unread` : undefined}
        colors={getRoleGradient(role)}
        right={headerRight}
      />
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', gap: 8 },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  filters: { paddingHorizontal: 16, paddingTop: 12, gap: 10 },
  chips: { gap: 8, paddingBottom: 4 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  chipActive: { backgroundColor: '#ede9fe', borderColor: '#c4b5fd' },
  chipText: { fontSize: 13, color: '#475569', fontWeight: '600' },
  chipTextActive: { color: '#5b21b6' },
  sectionTitle: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 6,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: '#64748b',
  },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: '#e2e8f0' },
  listContent: { paddingBottom: 120 },
  clearRead: {
    alignSelf: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  clearReadText: { color: '#e11d48', fontWeight: '600', fontSize: 14 },
  retention: {
    textAlign: 'center',
    color: '#94a3b8',
    fontSize: 12,
    paddingBottom: 12,
  },
});
