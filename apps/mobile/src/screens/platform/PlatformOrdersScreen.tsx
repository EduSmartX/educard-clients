/**
 * Store orders from every school (agents: their own schools), filtered by status.
 * Opened from a school, it starts filtered to that school. Opens an order to follow it
 * through to delivery.
 */

import { countOf, formatDate, type PlatformOrderRow } from '@educard/shared';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Package } from 'lucide-react-native';
import { useMemo } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import {
  PillBadge,
  PlatformListScreen,
  useListControls,
  useOrderTabs,
  usePlatformOrderPages,
  usePlatformRole,
  useSchoolScope,
} from '@/features/platform';
import { platformStyles } from '@/features/platform/components/platform-styles';
import { formatCurrency } from '@/features/store';
import type {
  PlatformTabNavigation,
  SharedStackParamList,
} from '@/navigation/types';

function OrderRow({
  order,
  onPress,
}: Readonly<{ order: PlatformOrderRow; onPress: () => void }>) {
  return (
    <TouchableOpacity style={platformStyles.card} onPress={onPress}>
      <View style={platformStyles.cardTop}>
        <View style={platformStyles.cardBody}>
          <Text style={platformStyles.title}>{order.order_number}</Text>
          <Text style={platformStyles.meta} numberOfLines={1}>
            {order.organization.name}
          </Text>
        </View>
        <PillBadge label={order.status_label} pill={order.status_pill} />
      </View>
      <Text style={platformStyles.meta}>
        {formatDate(order.placed_at)}
        {order.placed_by ? ` · ${order.placed_by}` : ''} ·{' '}
        {countOf(order.line_count, 'item')} ·{' '}
        {formatCurrency(order.total_amount)}
      </Text>
      {order.proofs.length > 0 ? (
        <View style={platformStyles.badges}>
          {order.proofs.map(proof => (
            <PillBadge
              key={proof.label}
              label={`${proof.count} ${proof.label}`}
              pill={proof.style}
            />
          ))}
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

export default function PlatformOrdersScreen() {
  const navigation = useNavigation<PlatformTabNavigation>();
  // Set only when opened from a school (the PlatformSchoolOrders route).
  const school = useRoute().params as
    | SharedStackParamList['PlatformSchoolOrders']
    | undefined;
  const { isAdmin } = usePlatformRole();
  const controls = useListControls();
  const { debouncedSearch, chip } = controls;
  const scope = useSchoolScope(school);
  const { organization } = scope;
  const params = useMemo(
    () => ({ search: debouncedSearch, status: chip, organization }),
    [debouncedSearch, chip, organization],
  );
  const query = usePlatformOrderPages(params);
  const tabParams = useMemo(() => ({ organization }), [organization]);
  const { data: tabs = [] } = useOrderTabs(tabParams);

  return (
    <PlatformListScreen
      title="Orders & shipments"
      subtitle={
        isAdmin
          ? 'Review orders, update progress and shipments'
          : "Follow your schools' orders and deliveries"
      }
      showBack={!!school}
      scope={scope.chip}
      search={controls.search}
      onSearch={controls.setSearch}
      searchPlaceholder="Order number or school"
      chips={tabs}
      chip={chip}
      onChip={controls.setChip}
      query={query}
      keyOf={order => order.public_id}
      renderItem={order => (
        <OrderRow
          order={order}
          onPress={() =>
            navigation.navigate('PlatformOrder', { id: order.public_id })
          }
        />
      )}
      noun="order"
      emptyIcon={<Package size={40} color="#94a3b8" />}
      emptyMessage="No orders found"
      errorMessage="Could not load the orders"
    />
  );
}
