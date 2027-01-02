/**
 * Store Cart Screen - review lines and place the order
 */

import { type CartItem } from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import { CheckSquare, ShoppingCart, Square, Trash2 } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StoreHeader } from '@/features/store/components/StoreHeader';
import { SubmitButton } from '@/components/common';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/common/ListStates';
import {
  describeConfiguration,
  formatCurrency,
  lineStudentCount,
  useCart,
  useClearCart,
  useIsCartSaving,
  usePlaceOrder,
  useRemoveCartItem,
  useUpdateCartItem,
} from '@/features/store';
import { StudentSizesBreakdown } from '@/features/store/components/OrderSummary';
import type { SharedStackNavigation } from '@/navigation/types';
import { layoutStyles } from '@/styles';
import { showToast } from '@/utils/toast';

/**
 * The cart. Every line starts ticked; untick lines to order only the rest (they stay in
 * the cart for later). It orders exactly what the user sees: nothing can be edited or ordered while a
 * quantity edit or removal is saving or the order is being placed, so each tap uses the
 * saved quantity. A failed load is shown as an error, not an empty cart.
 */
export default function StoreCartScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const insets = useSafeAreaInsets();
  const [notes, setNotes] = useState('');
  // Lines left out of the next order. New lines start picked, so the default is "all".
  const [skipped, setSkipped] = useState<Set<string>>(() => new Set());

  const { data, isLoading, isError, refetch } = useCart();
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const clear = useClearCart();
  const place = usePlaceOrder();
  const isCartSaving = useIsCartSaving();
  const isLocked = isCartSaving || place.isPending;

  const cart = data?.data;
  const items = cart?.items ?? [];
  const picked = items.filter(item => !skipped.has(item.public_id));
  const allPicked = picked.length === items.length;
  const pickedTotal = picked.reduce(
    (sum, item) => sum + Number(item.line_total),
    0,
  );
  const toggle = (publicId: string) =>
    setSkipped(current => {
      const next = new Set(current);
      if (next.has(publicId)) {
        next.delete(publicId);
      } else {
        next.add(publicId);
      }
      return next;
    });
  const toggleAll = () =>
    setSkipped(
      allPicked ? new Set(items.map(item => item.public_id)) : new Set(),
    );

  /**
   * The revision ties the order to the cart on screen: the server refuses it if the cart
   * changed (e.g. on another device), and a retry of the same cart never orders twice.
   * With no response the order may have gone through; the cart and orders refetch to show
   * it, and placing it again with the same cart returns that order.
   */
  const handlePlaceOrder = () => {
    place.mutate(
      {
        notes,
        cart_revision: cart?.revision,
        // Only some lines picked: those are ordered, the rest stay in the cart.
        item_ids: allPicked ? undefined : picked.map(item => item.public_id),
      },
      {
        onSuccess: response => {
          showToast('success', `Order ${response.data.order_number} placed`);
          setNotes('');
          setSkipped(new Set());
          navigation.navigate('StoreOrders');
        },
        onError: (error: unknown) =>
          showToast(
            'error',
            (error as { response?: unknown })?.response
              ? 'Could not place this order'
              : 'Could not confirm the order. Place it again: it will not be ordered twice.',
          ),
      },
    );
  };

  /** A line with one piece per named student has no stepper: change the students, not the count. */
  const renderItem = ({ item }: { item: CartItem }) => {
    const summary = describeConfiguration(item.configuration);
    const perStudent = lineStudentCount(item.configuration) !== undefined;
    const isPicked = !skipped.has(item.public_id);
    return (
      <View style={[styles.card, !isPicked && styles.cardSkipped]}>
        <View style={styles.cardTop}>
          <TouchableOpacity
            style={styles.check}
            onPress={() => toggle(item.public_id)}
            disabled={isLocked}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isPicked }}
            accessibilityLabel={`Order ${item.product_name}`}
            hitSlop={8}
          >
            {isPicked ? (
              <CheckSquare size={22} color="#2563eb" />
            ) : (
              <Square size={22} color="#94a3b8" />
            )}
          </TouchableOpacity>
          <View style={styles.cardInfo}>
            <Text style={styles.cardTitle}>{item.product_name}</Text>
            {summary ? <Text style={styles.cardMeta}>{summary}</Text> : null}
            <StudentSizesBreakdown configuration={item.configuration} />
            <Text style={styles.cardMeta}>
              {formatCurrency(item.unit_price)} each
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => removeItem.mutate(item.public_id)}
            disabled={isLocked}
            accessibilityLabel={`Remove ${item.product_name}`}
          >
            <Trash2 size={18} color="#ef4444" />
          </TouchableOpacity>
        </View>

        <View style={styles.cardBottom}>
          {perStudent ? (
            <Text style={styles.cardMeta}>
              Qty {item.quantity} · one per student
            </Text>
          ) : (
            <View style={styles.stepper}>
              <TouchableOpacity
                style={[
                  styles.stepperButton,
                  isLocked && styles.stepperButtonDisabled,
                ]}
                disabled={isLocked}
                onPress={() =>
                  updateItem.mutate({
                    publicId: item.public_id,
                    quantity: Math.max(1, item.quantity - 1),
                  })
                }
              >
                <Text style={styles.stepperText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.quantity}>{item.quantity}</Text>
              <TouchableOpacity
                style={[
                  styles.stepperButton,
                  isLocked && styles.stepperButtonDisabled,
                ]}
                disabled={isLocked}
                onPress={() =>
                  updateItem.mutate({
                    publicId: item.public_id,
                    quantity: item.quantity + 1,
                  })
                }
              >
                <Text style={styles.stepperText}>+</Text>
              </TouchableOpacity>
            </View>
          )}
          <Text style={styles.lineTotal}>
            {formatCurrency(item.line_total)}
          </Text>
        </View>
      </View>
    );
  };

  let content: ReactNode;
  if (isLoading) {
    content = <LoadingState color="#2563eb" />;
  } else if (isError && !cart) {
    content = (
      <ErrorState
        message="Could not load your cart"
        onRetry={() => void refetch()}
      />
    );
  } else if (items.length === 0) {
    content = (
      <EmptyState
        icon={<ShoppingCart size={40} color="#9ca3af" />}
        message="Your cart is empty"
        subMessage="Browse the store to add products."
      />
    );
  } else {
    content = (
      <>
        <FlatList
          data={items}
          keyExtractor={item => item.public_id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View style={styles.selectRow}>
              <TouchableOpacity
                style={styles.selectAll}
                onPress={toggleAll}
                disabled={isLocked}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: allPicked }}
              >
                {allPicked ? (
                  <CheckSquare size={20} color="#2563eb" />
                ) : (
                  <Square size={20} color="#94a3b8" />
                )}
                <Text style={styles.selectAllText}>Select all</Text>
              </TouchableOpacity>
              <Text style={styles.selectCount}>
                {picked.length} of {items.length} selected
              </Text>
            </View>
          }
        />

        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>
              {allPicked
                ? 'Subtotal'
                : `Selected (${picked.length} of ${items.length})`}
            </Text>
            <Text style={styles.summaryValue}>
              {formatCurrency(allPicked ? (cart?.subtotal ?? 0) : pickedTotal)}
            </Text>
          </View>
          <TextInput
            style={styles.notes}
            placeholder="Notes for the supplier (optional)"
            value={notes}
            onChangeText={setNotes}
            multiline
          />
          <SubmitButton
            label={
              allPicked
                ? 'Place order'
                : `Order ${picked.length} item${picked.length === 1 ? '' : 's'}`
            }
            onPress={handlePlaceOrder}
            isLoading={place.isPending}
            disabled={isCartSaving || picked.length === 0}
          />
        </View>
      </>
    );
  }

  return (
    <View style={layoutStyles.container}>
      <StoreHeader
        title="Cart"
        right={
          items.length > 0 ? (
            <TouchableOpacity
              onPress={() => clear.mutate(undefined)}
              disabled={isLocked}
            >
              <Text style={styles.clearText}>Clear</Text>
            </TouchableOpacity>
          ) : undefined
        }
      />

      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  clearText: { fontSize: 14, fontWeight: '600', color: '#fff' },
  list: { padding: 16 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 14,
    marginBottom: 12,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between' },
  cardSkipped: { opacity: 0.55 },
  check: { paddingRight: 10, paddingTop: 1 },
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  selectAll: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  selectAllText: { fontSize: 14, fontWeight: '600', color: '#111827' },
  selectCount: { fontSize: 13, color: '#6b7280' },
  cardInfo: { flex: 1, paddingRight: 12 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: '#111827' },
  cardMeta: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  link: { fontSize: 12, fontWeight: '600', color: '#2563eb', marginTop: 4 },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepperButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperButtonDisabled: { opacity: 0.4 },
  stepperText: { fontSize: 18, color: '#111827' },
  quantity: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    minWidth: 24,
    textAlign: 'center',
  },
  lineTotal: { fontSize: 15, fontWeight: '700', color: '#111827' },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    backgroundColor: '#fff',
    padding: 16,
    gap: 12,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryLabel: { fontSize: 15, color: '#6b7280' },
  summaryValue: { fontSize: 17, fontWeight: '700', color: '#111827' },
  notes: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 60,
    textAlignVertical: 'top',
    fontSize: 14,
    color: '#111827',
  },
});
