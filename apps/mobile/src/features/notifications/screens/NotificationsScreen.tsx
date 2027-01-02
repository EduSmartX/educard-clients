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
import { Bell, CheckCheck, Settings, Tag } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import {
  RefreshControl,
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
import { ScreenHeader, SearchableSelect } from '@/components/ui';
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

/** All / Unread as two tabs, each with its count. */
function StatusTabs({
  value,
  onChange,
  allCount,
  unreadCount,
}: Readonly<{
  value: NotificationStatusFilter;
  onChange: (value: NotificationStatusFilter) => void;
  allCount?: number;
  unreadCount: number;
}>) {
  const tabs: {
    value: NotificationStatusFilter;
    label: string;
    count?: number;
  }[] = [
    { value: 'all', label: NOTIFICATION_TEXT.ALL, count: allCount },
    { value: 'unread', label: NOTIFICATION_TEXT.UNREAD, count: unreadCount },
  ];
  return (
    <View style={styles.tabs} accessibilityRole="tablist">
      {tabs.map(tab => {
        const active = tab.value === value;
        return (
          <TouchableOpacity
            key={tab.value}
            style={[styles.tab, active && styles.tabActive]}
            onPress={() => onChange(tab.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.tabText, active && styles.tabTextActive]}>
              {tab.label}
            </Text>
            {tab.count !== undefined ? (
              <View style={[styles.count, active && styles.countActive]}>
                <Text
                  style={[styles.countText, active && styles.countTextActive]}
                >
                  {tab.count}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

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
  // The All count for the tab; the same query as the list while All is shown.
  const allList = useNotificationList(
    useMemo(
      () => ({ status: 'all' as const, category: category || undefined }),
      [category],
    ),
  );
  const allCount = allList.data?.pages[0]?.pagination?.count;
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
  const categoryLabels = new Map(
    categories.map(each => [each.key as string, each.label]),
  );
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
        <StatusTabs
          value={status}
          onChange={setStatus}
          allCount={allCount}
          unreadCount={unread}
        />
        {categories.length > 0 && (
          <View style={styles.categoryRow}>
            <Text style={styles.categoryLabel}>Filter by category</Text>
            <View style={styles.categorySelect}>
              <SearchableSelect
                value={category}
                onValueChange={setCategory}
                options={[
                  {
                    value: '',
                    label: `All categories (${categories.length})`,
                  },
                  ...categories.map(each => ({
                    value: each.key,
                    label: each.label,
                  })),
                ]}
                placeholder={`All categories (${categories.length})`}
                searchPlaceholder="Search categories..."
                emptyText="No categories found"
                leftIcon={<Tag size={16} color="#64748b" />}
              />
            </View>
          </View>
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
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            {section.key === sections[0]?.key && unread > 0 ? (
              <TouchableOpacity
                onPress={() => markAllRead.mutate(category || undefined)}
                accessibilityRole="button"
                hitSlop={8}
              >
                <Text style={styles.markAll}>
                  {NOTIFICATION_TEXT.MARK_ALL_READ}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}
        renderItem={({ item }) => (
          <NotificationRow
            item={item}
            categoryLabel={categoryLabels.get(item.category)}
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
  filters: { paddingHorizontal: 16, paddingTop: 12, gap: 14 },
  tabs: { flexDirection: 'row', gap: 10 },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  tabActive: { borderColor: '#2563eb', backgroundColor: '#eff6ff' },
  tabText: { fontSize: 16, fontWeight: '600', color: '#475569' },
  tabTextActive: { color: '#1e3a8a' },
  count: {
    minWidth: 28,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    alignItems: 'center',
    backgroundColor: '#e2e8f0',
  },
  countActive: { backgroundColor: '#2563eb' },
  countText: { fontSize: 13, fontWeight: '700', color: '#475569' },
  countTextActive: { color: '#ffffff' },
  categoryRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  categoryLabel: { fontSize: 14, color: '#475569' },
  categorySelect: { flex: 1 },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 8,
  },
  markAll: { fontSize: 13, fontWeight: '600', color: '#475569' },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: '#64748b',
  },
  separator: { height: 10 },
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
