/**
 * Store Order Detail - one order opened from the order list: where it is in its steps,
 * what was ordered (with each line's choices), notes, shipments and the cancel actions.
 */

import { formatDate } from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { type ReactNode } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StoreHeader } from '@/features/store/components/StoreHeader';
import { ErrorState, LoadingState } from '@/components/common/ListStates';
import { useOrder } from '@/features/store';
import {
  OrderCancelActions,
  OrderItemsDetailed,
  OrderProgress,
  OrderShipments,
  OrderStatusNote,
  OrderStatusPill,
  useCancelOrder,
} from '@/features/store/components/OrderSummary';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';
import { layoutStyles } from '@/styles';

function Card({
  title,
  children,
}: Readonly<{ title?: string; children: ReactNode }>) {
  return (
    <View style={styles.card}>
      {title ? <Text style={styles.cardTitle}>{title}</Text> : null}
      {children}
    </View>
  );
}

export default function StoreOrderDetailScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const { orderId } =
    useRoute<RouteProp<SharedStackParamList, 'StoreOrderDetail'>>().params;
  const insets = useSafeAreaInsets();
  const {
    data: order,
    isLoading,
    isError,
    isRefetching,
    refetch,
  } = useOrder(orderId);
  const cancel = useCancelOrder();

  let content: ReactNode;
  if (isLoading) {
    content = <LoadingState color="#2563eb" />;
  } else if (!order) {
    content = (
      <ErrorState
        message={
          isError ? 'Could not load this order' : 'This order was not found'
        }
        onRetry={() => void refetch()}
      />
    );
  } else {
    const placedBy = order.placed_by_name ? ` by ${order.placed_by_name}` : '';
    content = (
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
          />
        }
      >
        <Card>
          <View style={styles.summaryTop}>
            <View style={styles.flex}>
              <Text style={styles.orderNumber}>{order.order_number}</Text>
              <Text style={styles.meta}>
                Placed {formatDate(order.placed_at)}
                {placedBy}
              </Text>
            </View>
            <OrderStatusPill order={order} />
          </View>
          <OrderStatusNote order={order} />
          <OrderProgress order={order} />
        </Card>

        <Card
          title={`Items (${order.items.length} item${
            order.items.length === 1 ? '' : 's'
          })`}
        >
          <OrderItemsDetailed order={order} />
          <OrderShipments
            order={order}
            onTrack={token =>
              navigation.navigate('ShipmentTracking', { token })
            }
          />
        </Card>

        {order.notes ? (
          <Card title="Notes">
            <Text style={styles.notes}>{order.notes}</Text>
          </Card>
        ) : null}

        <OrderCancelActions
          order={order}
          cancelDisabled={cancel.isPending}
          onCancel={cancel.requestCancel}
        />
      </ScrollView>
    );
  }

  return (
    <View style={layoutStyles.container}>
      <StoreHeader title="Order details" subtitle={order?.order_number} />
      {content}
      {cancel.dialog}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 14,
    gap: 8,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#111827' },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  flex: { flex: 1 },
  orderNumber: { fontSize: 17, fontWeight: '700', color: '#111827' },
  meta: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  notes: { fontSize: 14, color: '#374151' },
});
