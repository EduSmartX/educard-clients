/**
 * Store Orders Screen - follow placed orders and their shipments to delivery.
 *
 * ordered -> in review -> waiting for approval -> approved -> processing -> shipped ->
 * delivered (orders without ID cards skip the approval steps). The school can cancel by
 * itself until it approves; after that it calls EduCard.
 */

import {
  formatDate,
  type IdCardCorrectionLine,
  type Order,
} from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft, ChevronRight, Package } from 'lucide-react-native';
import { useMemo, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  type ListRenderItem,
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
import {
  ActiveFilters,
  FilterModal,
  buildOrderFilterFields,
  getOrderFilterLabels,
  orderFilterParams,
  type OrderFiltersState,
} from '@/components/filters';
import {
  useIdCardCorrections,
  useOrderFilterOptions,
  useOrderPages,
} from '@/features/store';
import { IdCardCorrectionsPanel } from '@/features/store/components/IdCardCorrectionsPanel';
import {
  OrderCancelActions,
  OrderLines,
  OrderShipments,
  OrderStatusNote,
  OrderStatusPill,
  OrderStepText,
  useCancelOrder,
} from '@/features/store/components/OrderSummary';
import type { SharedStackNavigation } from '@/navigation/types';
import { layoutStyles } from '@/styles';

/** "3 orders", or "3 orders match your filters" while filtering. */
function orderCountText(total: number, filtering: boolean): string {
  const count = `${total} order${total === 1 ? '' : 's'}`;
  if (!filtering) {
    return count;
  }
  return `${count} ${total === 1 ? 'matches' : 'match'} your filters`;
}

interface OrderCardProps {
  order: Order;
  /** What EduCard asked the school to fix on this order's ID cards. */
  corrections: IdCardCorrectionLine[];
  cancelDisabled: boolean;
  onOpen: (order: Order) => void;
  onCancel: (order: Order) => void;
  onTrack: (token: string) => void;
}

/**
 * Tap the card for the full order; Track and Cancel still act on their own. The card is
 * not one accessibility element, so screen readers reach Track, Cancel and "View details"
 * one by one.
 */
function OrderCard({
  order,
  corrections,
  cancelDisabled,
  onOpen,
  onCancel,
  onTrack,
}: Readonly<OrderCardProps>) {
  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.8}
      onPress={() => onOpen(order)}
      accessible={false}
    >
      <View style={styles.cardTop}>
        <View>
          <Text style={styles.orderNumber}>{order.order_number}</Text>
          <Text style={styles.meta}>{formatDate(order.placed_at)}</Text>
        </View>
        <OrderStatusPill order={order} />
      </View>

      <OrderStepText order={order} />
      <OrderStatusNote order={order} />
      <IdCardCorrectionsPanel lines={corrections} />
      <OrderLines order={order} />
      <OrderShipments order={order} onTrack={onTrack} />
      <OrderCancelActions
        order={order}
        cancelDisabled={cancelDisabled}
        onCancel={onCancel}
      />

      <TouchableOpacity
        style={styles.detailsRow}
        onPress={() => onOpen(order)}
        accessibilityRole="button"
        accessibilityLabel={`View details of order ${order.order_number}`}
      >
        <Text style={styles.detailsText}>View details</Text>
        <ChevronRight size={16} color="#2563eb" />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

function NoOrders({
  filtering,
  onClearFilters,
}: Readonly<{ filtering: boolean; onClearFilters: () => void }>) {
  return (
    <View style={styles.emptyWrap}>
      <EmptyState
        icon={<Package size={40} color="#9ca3af" />}
        message={filtering ? 'No orders match these filters' : 'No orders yet'}
        subMessage={
          filtering
            ? 'Try another status, product or date range.'
            : 'Orders you place from the store will appear here.'
        }
      />
      {filtering ? (
        <TouchableOpacity style={styles.clearButton} onPress={onClearFilters}>
          <Text style={styles.clearButtonText}>Clear filters</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

interface OrdersListProps {
  orders: Order[];
  renderOrder: ListRenderItem<Order>;
  header: string;
  bottomInset: number;
  isFetching: boolean;
  isFetchingNextPage: boolean;
  isRefetching: boolean;
  hasNextPage: boolean;
  fetchNextPage: () => Promise<unknown>;
  refetch: () => Promise<unknown>;
  /** Shown above the count, e.g. a part of the page that failed to load. */
  notice?: ReactNode;
}

/** The order cards, paged in as the list scrolls; pull to refresh. */
function OrdersList({
  orders,
  renderOrder,
  header,
  bottomInset,
  isFetching,
  isFetchingNextPage,
  isRefetching,
  hasNextPage,
  fetchNextPage,
  refetch,
  notice,
}: Readonly<OrdersListProps>) {
  return (
    <FlatList
      data={orders}
      keyExtractor={item => item.public_id}
      renderItem={renderOrder}
      contentContainerStyle={[styles.list, { paddingBottom: bottomInset + 24 }]}
      style={isFetching && !isFetchingNextPage ? styles.dimmed : null}
      ListHeaderComponent={
        <>
          {notice}
          <Text style={styles.count}>{header}</Text>
        </>
      }
      onEndReached={() => {
        if (hasNextPage && !isFetchingNextPage) {
          void fetchNextPage();
        }
      }}
      onEndReachedThreshold={0.4}
      ListFooterComponent={
        isFetchingNextPage ? (
          <ActivityIndicator style={styles.footer} color="#2563eb" />
        ) : null
      }
      refreshControl={
        <RefreshControl
          refreshing={isRefetching && !isFetchingNextPage}
          onRefresh={refetch}
        />
      }
    />
  );
}

/**
 * The school's orders, with the web page's filters (order number search, status, product,
 * dates). A failed load shows an error, not "no orders".
 */
export default function StoreOrdersScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const insets = useSafeAreaInsets();

  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<OrderFiltersState>({});
  const [showFilters, setShowFilters] = useState(false);
  const { data: filterOptions } = useOrderFilterOptions();
  const params = useMemo(
    () => orderFilterParams(filters, search),
    [filters, search],
  );
  const filtering = Object.keys(params).length > 0;
  const activeLabels = getOrderFilterLabels(filters, filterOptions);

  const {
    data,
    isLoading,
    isError,
    isFetching,
    isRefetching,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useOrderPages(params);
  const cancel = useCancelOrder();
  // EduCard's fix requests load on their own: a failure says so above the orders.
  const correctionsQuery = useIdCardCorrections();
  const corrections = correctionsQuery.data ?? [];
  const correctionsFailed = correctionsQuery.isError && !correctionsQuery.data;
  const refreshAll = () => Promise.all([refetch(), correctionsQuery.refetch()]);

  const orders = data?.items ?? [];
  const total = data?.totalCount ?? 0;
  const clearAll = () => {
    setFilters({});
    setSearch('');
  };
  const removeFilter = (key: string) =>
    setFilters(current => {
      const next = { ...current };
      delete next[key as keyof OrderFiltersState];
      return next;
    });
  const renderOrder = ({ item }: { item: Order }) => (
    <OrderCard
      order={item}
      corrections={corrections.filter(
        line => line.order_public_id === item.public_id,
      )}
      cancelDisabled={cancel.isPending}
      onOpen={order =>
        navigation.navigate('StoreOrderDetail', { orderId: order.public_id })
      }
      onCancel={cancel.requestCancel}
      onTrack={token => navigation.navigate('ShipmentTracking', { token })}
    />
  );

  // The failure notice scrolls with the orders; with no order cards it sits above the
  // empty or error state instead, so it is never hidden.
  const correctionsNotice = correctionsFailed ? (
    <ErrorState
      message="Could not load EduCard's requests to fix details"
      onRetry={() => void correctionsQuery.refetch()}
    />
  ) : null;
  const listShown = !isLoading && orders.length > 0;

  let content: ReactNode;
  if (isLoading) {
    content = <LoadingState color="#2563eb" />;
  } else if (isError && orders.length === 0) {
    content = (
      <ErrorState
        message="Could not load your orders"
        onRetry={() => void refetch()}
      />
    );
  } else if (orders.length === 0) {
    content = <NoOrders filtering={filtering} onClearFilters={clearAll} />;
  } else {
    content = (
      <OrdersList
        orders={orders}
        renderOrder={renderOrder}
        header={orderCountText(total, filtering)}
        bottomInset={insets.bottom}
        isFetching={isFetching}
        isFetchingNextPage={isFetchingNextPage}
        isRefetching={isRefetching}
        hasNextPage={hasNextPage}
        fetchNextPage={fetchNextPage}
        refetch={refreshAll}
        notice={correctionsNotice}
      />
    );
  }

  return (
    <View style={[layoutStyles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ChevronLeft size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Orders</Text>
        <View style={styles.headerSpacer} />
      </View>

      <SearchBar
        value={search}
        onSearch={setSearch}
        placeholder="Order number, e.g. 000010"
        onFilterPress={() => setShowFilters(true)}
        activeFilterCount={activeLabels.length}
      />
      <ActiveFilters
        filters={activeLabels}
        onRemove={removeFilter}
        onClearAll={clearAll}
      />

      {listShown ? null : correctionsNotice}
      {content}

      <FilterModal
        visible={showFilters}
        onClose={() => setShowFilters(false)}
        onApply={applied => {
          setFilters(applied as OrderFiltersState);
          setShowFilters(false);
        }}
        fields={buildOrderFilterFields(filterOptions)}
        currentFilters={filters as Record<string, unknown>}
        title="Filter orders"
      />

      {cancel.dialog}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  headerSpacer: { width: 24 },
  list: { padding: 16 },
  count: { fontSize: 13, color: '#4b5563', marginBottom: 10 },
  dimmed: { opacity: 0.6 },
  footer: { paddingVertical: 16 },
  emptyWrap: { flex: 1 },
  clearButton: {
    alignSelf: 'center',
    marginTop: -24,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#fff',
  },
  clearButtonText: { fontSize: 15, fontWeight: '600', color: '#111827' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 14,
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  orderNumber: { fontSize: 15, fontWeight: '700', color: '#111827' },
  meta: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 2,
    marginTop: 12,
  },
  detailsText: { fontSize: 13, fontWeight: '600', color: '#2563eb' },
});
