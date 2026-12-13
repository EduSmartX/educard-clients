/**
 * A platform console list screen: gradient header, search, quick-filter chips and a
 * list that pages in as it scrolls (pull to refresh). Schools, complaints, orders and
 * the team all use it, so they load, fail and come up empty the same way.
 */

import { countOf, useDebounce } from '@educard/shared';
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SearchBar } from '@/components/common';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/common/ListStates';
import { ScreenHeader } from '@/components/ui';
import { layoutStyles } from '@/styles';

import { PLATFORM_GRADIENT, PLATFORM_PRIMARY } from './platform-styles';

/**
 * Search text (sent once typing stops) and the active quick filter. A `filter` passed
 * in the route (e.g. from a dashboard card) switches the chip when it changes.
 */
export function useListControls(routeFilter?: string) {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 400);
  const [chip, setChip] = useState(routeFilter ?? '');
  useEffect(() => {
    if (routeFilter !== undefined) {
      setChip(routeFilter);
    }
  }, [routeFilter]);
  return { search, setSearch, debouncedSearch, chip, setChip };
}

export interface FilterChip {
  value: string;
  label: string;
  count?: number;
}

/** One-tap filters ("All", "Pending", ...); the active one is filled. */
export function FilterChips({
  chips,
  value,
  onChange,
}: Readonly<{
  chips: FilterChip[];
  value: string;
  onChange: (value: string) => void;
}>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chips}
    >
      {chips.map(chip => {
        const active = chip.value === value;
        return (
          <TouchableOpacity
            key={chip.value || 'all'}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => onChange(chip.value)}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>
              {chip.label}
              {chip.count === undefined ? '' : ` · ${chip.count}`}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

/** The parts of an infinite query result the list reads. */
export interface PagedQuery<T> {
  data?: { items: T[]; totalCount: number };
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  isRefetching: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  fetchNextPage: () => Promise<unknown>;
  refetch: () => Promise<unknown>;
}

interface PlatformListScreenProps<T> {
  title: string;
  subtitle?: string;
  /** Tab screens have no back button; pushed screens do. */
  showBack?: boolean;
  headerRight?: ReactNode;
  search: string;
  onSearch: (value: string) => void;
  searchPlaceholder: string;
  chips?: FilterChip[];
  chip?: string;
  onChip?: (value: string) => void;
  query: PagedQuery<T>;
  keyOf: (item: T) => string;
  renderItem: (item: T) => ReactElement;
  /** "school" → "12 schools". */
  noun: string;
  emptyIcon: ReactNode;
  emptyMessage: string;
  errorMessage: string;
}

export function PlatformListScreen<T>({
  title,
  subtitle,
  showBack = false,
  headerRight,
  search,
  onSearch,
  searchPlaceholder,
  chips,
  chip = '',
  onChip,
  query,
  keyOf,
  renderItem,
  noun,
  emptyIcon,
  emptyMessage,
  errorMessage,
}: Readonly<PlatformListScreenProps<T>>) {
  const insets = useSafeAreaInsets();
  const items = query.data?.items ?? [];

  let content: ReactNode;
  if (query.isLoading) {
    content = <LoadingState color={PLATFORM_PRIMARY} />;
  } else if (query.isError && items.length === 0) {
    // A failed load is not an empty list.
    content = (
      <ErrorState message={errorMessage} onRetry={() => void query.refetch()} />
    );
  } else if (items.length === 0) {
    content = (
      <EmptyState
        icon={emptyIcon}
        message={emptyMessage}
        subMessage={
          search || chip ? 'Try another search or filter.' : undefined
        }
      />
    );
  } else {
    content = (
      <FlatList
        data={items}
        keyExtractor={keyOf}
        renderItem={({ item }) => renderItem(item)}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + 24 },
        ]}
        style={
          query.isFetching && !query.isFetchingNextPage ? styles.dimmed : null
        }
        ListHeaderComponent={
          <Text style={styles.count}>
            {countOf(query.data?.totalCount ?? 0, noun)}
          </Text>
        }
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage) {
            void query.fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          query.isFetchingNextPage ? (
            <ActivityIndicator style={styles.footer} color={PLATFORM_PRIMARY} />
          ) : null
        }
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching && !query.isFetchingNextPage}
            onRefresh={() => void query.refetch()}
          />
        }
      />
    );
  }

  return (
    <View style={layoutStyles.container}>
      <ScreenHeader
        title={title}
        subtitle={subtitle}
        colors={PLATFORM_GRADIENT}
        showBack={showBack}
        right={headerRight}
      />
      <SearchBar
        value={search}
        onChangeText={onSearch}
        placeholder={searchPlaceholder}
        showFilter={false}
      />
      {chips && onChip ? (
        <FilterChips chips={chips} value={chip} onChange={onChip} />
      ) : null}
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { paddingHorizontal: 16, paddingBottom: 8, gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  chipActive: { borderColor: PLATFORM_PRIMARY, backgroundColor: '#f3efff' },
  chipText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  chipTextActive: { color: PLATFORM_PRIMARY },
  list: { padding: 16, gap: 10 },
  count: { fontSize: 13, color: '#64748b', marginBottom: 2 },
  dimmed: { opacity: 0.6 },
  footer: { paddingVertical: 16 },
});
