/**
 * A platform console list screen: gradient header, search, a quick-filter dropdown and a
 * list that pages in as it scrolls (pull to refresh). Schools, complaints, orders and
 * the team all use it, so they load, fail and come up empty the same way.
 */

import { countOf } from '@educard/shared';
import {
  useNavigation,
  type NavigationProp,
  type ParamListBase,
} from '@react-navigation/native';
import { X } from 'lucide-react-native';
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
  ActiveFilters,
  useFilterSheet,
  type FilterGroup,
} from '@/components/filters';
import { FormDropdown } from '@/components/forms/FormDropdown';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/common/ListStates';
import { ScreenHeader } from '@/components/ui';
import { HeaderActions } from '@/features/search';
import { layoutStyles } from '@/styles';

import { PLATFORM_GRADIENT, PLATFORM_PRIMARY } from './platform-styles';

/**
 * The search in effect (the SearchBar applies it once typing stops, or on the search key)
 * and the active quick filter. A `filter` passed in the route (e.g. from a dashboard card)
 * switches the chip. It is then cleared from the route, so asking for the same filter
 * again (after picking another chip) applies.
 */
export function useListControls(routeFilter?: string) {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const [search, setSearch] = useState('');
  const [chip, setChip] = useState(routeFilter ?? '');
  useEffect(() => {
    if (routeFilter !== undefined) {
      setChip(routeFilter);
      navigation.setParams({ filter: undefined });
    }
  }, [routeFilter, navigation]);
  return { search, setSearch, chip, setChip };
}

export interface FilterChip {
  value: string;
  label: string;
  count?: number;
}

/** The quick filters ("All", "Pending · 3", ...) as a dropdown under the search. */
export function FilterSelect({
  label,
  chips,
  value,
  onChange,
}: Readonly<{
  label: string;
  chips: FilterChip[];
  value: string;
  onChange: (value: string) => void;
}>) {
  const options = chips.map(chip => ({
    value: chip.value,
    label:
      chip.count === undefined ? chip.label : `${chip.label} · ${chip.count}`,
  }));
  return (
    <View style={styles.filter}>
      <FormDropdown
        label={label}
        options={options}
        value={value}
        onChange={onChange}
        searchable={false}
      />
    </View>
  );
}

/** The quick filters as one FilterModal field ("All" is the empty value, so left out). */
export function chipFilterField(label: string, chips: FilterChip[]) {
  return {
    name: 'chip',
    label,
    type: 'select' as const,
    options: chips
      .filter(item => item.value !== '')
      .map(item => ({
        value: item.value,
        label:
          item.count === undefined
            ? item.label
            : `${item.label} · ${item.count}`,
      })),
  };
}

/**
 * A list opened from one school starts filtered to it ("Adharsa School ×"); clearing
 * the chip shows every school again, and opening it from another school scopes it to that one.
 */
export function useSchoolScope(school?: { id: string; name: string }) {
  const schoolId = school?.id;
  const [scoped, setScoped] = useState(!!schoolId);
  useEffect(() => setScoped(!!schoolId), [schoolId]);
  const active = scoped && school ? school : null;
  return {
    organization: active?.id,
    chip: active ? (
      <ScopeChip label={active.name} onClear={() => setScoped(false)} />
    ) : null,
  };
}

function ScopeChip({
  label,
  onClear,
}: Readonly<{ label: string; onClear: () => void }>) {
  return (
    <View style={styles.scope}>
      <Text style={styles.scopeLabel}>School</Text>
      <TouchableOpacity
        style={styles.scopeChip}
        onPress={onClear}
        accessibilityRole="button"
        accessibilityLabel={`Show every school, not only ${label}`}
      >
        <Text style={styles.scopeChipText} numberOfLines={1}>
          {label}
        </Text>
        <X size={14} color={PLATFORM_PRIMARY} />
      </TouchableOpacity>
    </View>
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
  /** The search in effect; `onSearch` gets the next one once typing stops. */
  search: string;
  onSearch: (value: string) => void;
  searchPlaceholder: string;
  chips?: FilterChip[];
  chip?: string;
  onChip?: (value: string) => void;
  /** Label over the filter dropdown. */
  filterLabel?: string;
  /** More filters for the same sheet (e.g. a master table's own fields). */
  extraFilters?: FilterGroup[];
  /** Extra filter shown under the search (e.g. the school chip). */
  scope?: ReactNode;
  query: PagedQuery<T>;
  /** Also run on pull-to-refresh (e.g. to refresh the chip counts with the list). */
  onRefresh?: () => void;
  keyOf: (item: T) => string;
  renderItem: (item: T) => ReactElement;
  /** "school" → "12 schools". */
  noun: string;
  emptyIcon: ReactNode;
  emptyMessage: string;
  errorMessage: string;
}

/**
 * A platform list screen. A failed load shows an error, not an empty list; an empty list
 * can still be pulled to refresh. Tab screens show search and the user's picture in the
 * header; pushed screens keep their own actions.
 */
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
  filterLabel = 'Status',
  extraFilters = [],
  scope,
  query,
  onRefresh,
  keyOf,
  renderItem,
  noun,
  emptyIcon,
  emptyMessage,
  errorMessage,
}: Readonly<PlatformListScreenProps<T>>) {
  const insets = useSafeAreaInsets();
  const items = query.data?.items ?? [];
  const filters = useFilterSheet(
    [
      ...(chips && onChip
        ? [
            {
              ...chipFilterField(filterLabel, chips),
              value: chip,
              onChange: onChip,
            },
          ]
        : []),
      ...extraFilters,
    ],
    `Filter ${noun}s`,
  );
  const hasFilter = Boolean(chips && onChip) || extraFilters.length > 0;
  const refresh = () => {
    void query.refetch();
    onRefresh?.();
  };
  const refreshControl = (
    <RefreshControl
      refreshing={query.isRefetching && !query.isFetchingNextPage}
      onRefresh={refresh}
    />
  );

  let content: ReactNode;
  if (query.isLoading) {
    content = <LoadingState color={PLATFORM_PRIMARY} />;
  } else if (query.isError && items.length === 0) {
    content = (
      <ErrorState message={errorMessage} onRetry={() => void query.refetch()} />
    );
  } else if (items.length === 0) {
    content = (
      <ScrollView
        contentContainerStyle={styles.emptyScroll}
        refreshControl={refreshControl}
      >
        <EmptyState
          icon={emptyIcon}
          message={emptyMessage}
          subMessage={
            search || filters.count > 0 || scope
              ? 'Try another search or filter.'
              : undefined
          }
        />
      </ScrollView>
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
          // Not during a refresh either: the next page would land on stale pages.
          if (query.hasNextPage && !query.isFetching) {
            void query.fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          query.isFetchingNextPage ? (
            <ActivityIndicator style={styles.footer} color={PLATFORM_PRIMARY} />
          ) : null
        }
        refreshControl={refreshControl}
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
        right={headerRight ?? (showBack ? undefined : <HeaderActions />)}
      />
      <SearchBar
        value={search}
        onSearch={onSearch}
        placeholder={searchPlaceholder}
        showFilter={hasFilter}
        onFilterPress={filters.open}
        activeFilterCount={filters.count}
      />
      {filters.count > 0 ? (
        <ActiveFilters
          filters={filters.active.map(item => ({ ...item, value: item.key }))}
          onRemove={filters.clear}
          onClearAll={filters.clearAll}
        />
      ) : null}
      {filters.sheet}
      {scope}
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  // FormDropdown brings its own bottom margin.
  filter: { paddingHorizontal: 16, marginBottom: -6 },
  list: { padding: 16, gap: 10 },
  emptyScroll: { flexGrow: 1 },
  count: { fontSize: 13, color: '#64748b', marginBottom: 2 },
  dimmed: { opacity: 0.6 },
  footer: { paddingVertical: 16 },
  scope: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  scopeLabel: { fontSize: 13, fontWeight: '600', color: '#334155' },
  scopeChip: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#ddd6fe',
    backgroundColor: '#f5f3ff',
  },
  scopeChipText: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '700',
    color: PLATFORM_PRIMARY,
  },
});
