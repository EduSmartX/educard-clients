/**
 * Store orders from every school (agents: their own schools), filtered by status, product
 * (an order shows when any of its lines is one of the products) and the date it was placed.
 * Opened from a school, it starts filtered to that school. Opens an order to follow it
 * through to delivery.
 */

import { countOf, formatDate, type PlatformOrderRow } from '@educard/shared';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Package } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import {
  PillBadge,
  PlatformListScreen,
  useListControls,
  useOrderProducts,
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

/** `school` is set only when opened from a school (the PlatformSchoolOrders route). */
export default function PlatformOrdersScreen() {
  const navigation = useNavigation<PlatformTabNavigation>();
  const school = useRoute().params as
    | SharedStackParamList['PlatformSchoolOrders']
    | undefined;
  const { isAdmin } = usePlatformRole();
  const controls = useListControls();
  const { search, chip } = controls;
  const scope = useSchoolScope(school);
  const { organization } = scope;
  const [products, setProducts] = useState<string[]>([]);
  const [placedFrom, setPlacedFrom] = useState('');
  const [placedTo, setPlacedTo] = useState('');
  // School, product and dates narrow the status counts as well as the list.
  const tabParams = useMemo(
    () => ({
      organization,
      product: products.length ? products.join(',') : undefined,
      placed_from: placedFrom || undefined,
      placed_to: placedTo || undefined,
    }),
    [organization, products, placedFrom, placedTo],
  );
  const params = useMemo(
    () => ({ ...tabParams, search, status: chip }),
    [tabParams, search, chip],
  );
  const query = usePlatformOrderPages(params);
  const { data: tabs = [] } = useOrderTabs(tabParams);
  const productParams = useMemo(() => ({ organization }), [organization]);
  const { data: productOptions = [] } = useOrderProducts(productParams);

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
      extraFilters={[
        {
          name: 'product',
          label: 'Products',
          icon: '📦',
          type: 'multiselect',
          placeholder: 'All products',
          value: products,
          onChange: setProducts,
          options: productOptions,
        },
        {
          name: 'placed_from',
          label: 'Ordered from',
          icon: '📅',
          type: 'date',
          value: placedFrom,
          onChange: setPlacedFrom,
        },
        {
          name: 'placed_to',
          label: 'Ordered to',
          icon: '📅',
          type: 'date',
          value: placedTo,
          onChange: setPlacedTo,
        },
      ]}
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
