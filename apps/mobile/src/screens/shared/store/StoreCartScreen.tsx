/**
 * Store Cart Screen - review lines and place the order
 */

import {
  CUSTOM_FEATURES_KEY,
  STORE_CONFIG_KEY,
  type CartItem,
  type CartItemConfiguration,
} from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft, ShoppingCart, Trash2 } from 'lucide-react-native';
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

import { SubmitButton } from '@/components/common';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/common/ListStates';
import {
  describeStudentSizes,
  formatCurrency,
  lineStudentCount,
  lineStudentSizes,
  useCart,
  useClearCart,
  useIsCartSaving,
  usePlaceOrder,
  useRemoveCartItem,
  useUpdateCartItem,
} from '@/features/store';
import type { SharedStackNavigation } from '@/navigation/types';
import { layoutStyles } from '@/styles';
import { showToast } from '@/utils/toast';

/** Tap to show which student gets which size. */
function StudentSizesBreakdown({ item }: Readonly<{ item: CartItem }>) {
  const [open, setOpen] = useState(false);
  const lines = describeStudentSizes(lineStudentSizes(item.configuration));
  if (lines.length === 0) {
    return null;
  }
  return (
    <View>
      <TouchableOpacity onPress={() => setOpen(current => !current)}>
        <Text style={styles.link}>
          {open ? 'Hide sizes by student' : 'Sizes by student'}
        </Text>
      </TouchableOpacity>
      {open &&
        lines.map(line => (
          <Text key={line} style={styles.cardMeta}>
            {line}
          </Text>
        ))}
    </View>
  );
}

/** Configuration keys the student count already describes. */
const STUDENT_CONFIG_KEYS = new Set<string>([
  STORE_CONFIG_KEY.STUDENT_IDS,
  STORE_CONFIG_KEY.STUDENTS,
  STORE_CONFIG_KEY.ALL_STUDENTS,
]);

/** The summary parts for one configuration entry. */
function describeConfigurationEntry(
  code: string,
  value: CartItemConfiguration[string],
): string[] {
  if (code === CUSTOM_FEATURES_KEY) {
    return Object.entries(value as Record<string, string>).map(
      ([name, custom]) => `${name}: ${custom}`,
    );
  }
  if (Array.isArray(value)) {
    return [`${code}: ${value.length} selected`];
  }
  // Class, template and book set are server snapshots; show their names.
  if (value !== null && typeof value === 'object') {
    const name = (value as { name?: unknown }).name;
    return typeof name === 'string' && name
      ? [`${code.replaceAll('_', ' ')}: ${name}`]
      : [];
  }
  return [`${code}: ${String(value)}`];
}

function describeConfiguration(item: CartItem): string {
  const parts: string[] = [];
  const students = lineStudentCount(item.configuration);
  if (students !== undefined) {
    const noun = students === 1 ? 'student' : 'students';
    parts.push(
      item.configuration[STORE_CONFIG_KEY.ALL_STUDENTS] === true
        ? `All ${students} ${noun} of the class`
        : `${students} ${noun}`,
    );
  }

  for (const [code, value] of Object.entries(item.configuration ?? {})) {
    if (!STUDENT_CONFIG_KEYS.has(code)) {
      parts.push(...describeConfigurationEntry(code, value));
    }
  }

  return parts.join(' · ');
}

export default function StoreCartScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const insets = useSafeAreaInsets();
  const [notes, setNotes] = useState('');

  const { data, isLoading, isError, refetch } = useCart();
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const clear = useClearCart();
  const place = usePlaceOrder();
  // Order exactly what the user sees: wait for every quantity edit and removal to save.
  const isCartSaving = useIsCartSaving();
  // No edits while a change is saving or the order is being placed.
  const isLocked = isCartSaving || place.isPending;

  const cart = data?.data;
  const items = cart?.items ?? [];

  const handlePlaceOrder = () => {
    place.mutate(
      // The revision ties the order to the cart on screen: the server refuses it if the
      // cart changed (e.g. on another device), and a retry of the same cart never orders twice.
      { notes, cart_revision: cart?.revision },
      {
        onSuccess: response => {
          showToast('success', `Order ${response.data.order_number} placed`);
          setNotes('');
          navigation.navigate('StoreOrders');
        },
        onError: (error: unknown) =>
          showToast(
            'error',
            // No response: the order may have gone through; the cart and orders refetch to
            // show it, and placing it again with the same cart returns that order.
            (error as { response?: unknown })?.response
              ? 'Could not place this order'
              : 'Could not confirm the order. Place it again: it will not be ordered twice.',
          ),
      },
    );
  };

  const renderItem = ({ item }: { item: CartItem }) => {
    const summary = describeConfiguration(item);
    // One piece per named student: change the students, not the count.
    const perStudent = lineStudentCount(item.configuration) !== undefined;
    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.cardInfo}>
            <Text style={styles.cardTitle}>{item.product_name}</Text>
            {summary ? <Text style={styles.cardMeta}>{summary}</Text> : null}
            <StudentSizesBreakdown item={item} />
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
                // One change at a time: the next tap uses the saved quantity.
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
    // A failed load is not an empty cart.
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
        />

        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>
              {formatCurrency(cart?.subtotal ?? 0)}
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
            label="Place order"
            onPress={handlePlaceOrder}
            isLoading={place.isPending}
            disabled={isCartSaving}
          />
        </View>
      </>
    );
  }

  return (
    <View style={[layoutStyles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ChevronLeft size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Cart</Text>
        {items.length > 0 ? (
          <TouchableOpacity
            onPress={() => clear.mutate(undefined)}
            disabled={isLocked}
          >
            <Text style={styles.clearText}>Clear</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.headerSpacer} />
        )}
      </View>

      {content}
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
  clearText: { fontSize: 14, fontWeight: '600', color: '#ef4444' },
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
