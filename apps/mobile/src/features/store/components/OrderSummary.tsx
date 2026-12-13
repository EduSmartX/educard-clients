/**
 * A school's store order, piece by piece: status, steps, lines, shipments and the
 * cancel actions. Shared by the order list cards and the order detail screen.
 */

import {
  ORDER_STATUS,
  ORDER_STATUS_HINTS,
  ORDER_STATUS_LABELS,
  getErrorMessage,
  orderSteps,
  type CartItemConfiguration,
  type Order,
  type ShipmentSummary,
} from '@educard/shared';
import { parseISO } from 'date-fns';
import { MapPin, Phone } from 'lucide-react-native';
import { useState } from 'react';
import {
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SvgXml } from 'react-native-svg';

import { ReasonDialog } from '@/components/common/ReasonDialog';
import { useAppInfo } from '@/hooks/use-app-info';
import { showToast } from '@/utils/toast';

import { useUpdateOrderStatus } from '../hooks/use-store';
import {
  describeConfiguration,
  describeStudentSizes,
  formatCurrency,
  formatDate,
  lineStudentSizes,
} from '../utils/store-format';

import { StepProgress } from './ShipmentProgress';

const STATUS_COLOR: Record<string, string> = {
  ordered: '#f59e0b',
  in_review: '#2563eb',
  awaiting_approval: '#d97706',
  approved: '#16a34a',
  processing: '#7c3aed',
  shipped: '#0891b2',
  delivered: '#16a34a',
  cancelled: '#ef4444',
};

/** After approval the school calls EduCard to cancel (EduCard can until it ships). */
const CALL_TO_CANCEL: ReadonlySet<string> = new Set<string>([
  ORDER_STATUS.APPROVED,
  ORDER_STATUS.PROCESSING,
]);

/** A date-only value ("2026-12-05") as that calendar day, not UTC midnight shifted. */
function formatCalendarDate(value: string | null): string {
  return value ? formatDate(parseISO(value).toISOString()) : '';
}

/** Delivered on, expected by, or still to be confirmed. */
function deliveryText(shipment: ShipmentSummary): string {
  if (shipment.delivered_at) {
    return `Delivered ${formatDate(shipment.delivered_at)}`;
  }
  if (shipment.expected_delivery_date) {
    return `Expected by ${formatCalendarDate(shipment.expected_delivery_date)}`;
  }
  return 'Delivery date to be confirmed';
}

export function OrderStatusPill({ order }: Readonly<{ order: Order }>) {
  const color = STATUS_COLOR[order.status] ?? '#6b7280';
  return (
    <View style={[styles.statusPill, { backgroundColor: `${color}20` }]}>
      <Text style={[styles.statusText, { color }]}>
        {order.status_label ||
          ORDER_STATUS_LABELS[order.status] ||
          order.status}
      </Text>
    </View>
  );
}

/** "Step 2 of 7 · next: Waiting for approval"; nothing off the step track. */
export function OrderStepText({ order }: Readonly<{ order: Order }>) {
  const steps = orderSteps(order.needs_approval);
  const stepIndex = steps.indexOf(order.status);
  if (stepIndex < 0) {
    return null;
  }
  return (
    <Text style={styles.stepText}>
      Step {stepIndex + 1} of {steps.length}
      {stepIndex < steps.length - 1
        ? ` · next: ${ORDER_STATUS_LABELS[steps[stepIndex + 1]]}`
        : ''}
    </Text>
  );
}

/** Every step of the order, ticked up to where it is now; nothing once cancelled. */
export function OrderProgress({ order }: Readonly<{ order: Order }>) {
  if (order.cancellation || order.status === ORDER_STATUS.CANCELLED) {
    return null;
  }
  const steps = orderSteps(order.needs_approval);
  return (
    <StepProgress
      vertical
      labels={steps.map(step => ORDER_STATUS_LABELS[step] ?? step)}
      currentIndex={steps.indexOf(order.status)}
      color={STATUS_COLOR[order.status]}
    />
  );
}

/** Who cancelled and why, or what the current status means. */
export function OrderStatusNote({ order }: Readonly<{ order: Order }>) {
  const { cancellation } = order;
  if (!cancellation) {
    return <Text style={styles.hint}>{ORDER_STATUS_HINTS[order.status]}</Text>;
  }
  return (
    <View style={styles.cancelledBox}>
      <Text style={styles.cancelledTitle}>This order was cancelled</Text>
      {cancellation.by || cancellation.at ? (
        <Text style={styles.cancelledMeta}>
          {cancellation.by ? `by ${cancellation.by}` : ''}
          {cancellation.at ? ` on ${formatDate(cancellation.at)}` : ''}
        </Text>
      ) : null}
      {cancellation.reason ? (
        <Text style={styles.cancelledReason}>“{cancellation.reason}”</Text>
      ) : null}
    </View>
  );
}

/** Tap to show which student gets which size. */
export function StudentSizesBreakdown({
  configuration,
}: Readonly<{ configuration: CartItemConfiguration }>) {
  const [open, setOpen] = useState(false);
  const lines = describeStudentSizes(lineStudentSizes(configuration));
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
          <Text key={line} style={styles.meta}>
            {line}
          </Text>
        ))}
    </View>
  );
}

/** The order's lines and total; `detailed` adds each line's choices and unit price. */
export function OrderLines({
  order,
  detailed = false,
}: Readonly<{ order: Order; detailed?: boolean }>) {
  return (
    <View>
      {order.items.map((line, index) => {
        const summary = detailed
          ? describeConfiguration(line.configuration)
          : '';
        return (
          <View
            key={`${line.catalog_product_id}-${index}`}
            style={detailed ? styles.lineDetailed : styles.line}
          >
            <View style={styles.lineRow}>
              <Text style={[styles.lineText, styles.flex]}>
                {line.product_name} × {line.quantity}
              </Text>
              <Text style={styles.lineText}>
                {formatCurrency(line.line_total)}
              </Text>
            </View>
            {detailed ? (
              <>
                {summary ? <Text style={styles.meta}>{summary}</Text> : null}
                <StudentSizesBreakdown configuration={line.configuration} />
                <Text style={styles.meta}>
                  {formatCurrency(line.unit_price)} each
                </Text>
              </>
            ) : null}
          </View>
        );
      })}

      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Total</Text>
        <Text style={styles.totalValue}>
          {formatCurrency(order.total_amount)}
        </Text>
      </View>
    </View>
  );
}

function ShipmentRow({
  shipment,
  onTrack,
}: Readonly<{
  shipment: ShipmentSummary;
  onTrack: () => void;
}>) {
  return (
    <TouchableOpacity style={styles.shipment} onPress={onTrack}>
      <View style={styles.qr}>
        <SvgXml xml={shipment.qr_svg} width={64} height={64} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.shipmentNumber}>{shipment.shipment_number}</Text>
        <Text style={styles.shipmentStatus}>{shipment.status_label}</Text>
        {shipment.current_location ? (
          <View style={styles.locationRow}>
            <MapPin size={12} color="#6b7280" />
            <Text style={styles.meta}>{shipment.current_location}</Text>
          </View>
        ) : null}
        <Text style={styles.meta}>{deliveryText(shipment)}</Text>
      </View>
      <Text style={styles.trackLink}>Track</Text>
    </TouchableOpacity>
  );
}

/** The order's shipments, each opening its tracking page; nothing before shipping. */
export function OrderShipments({
  order,
  onTrack,
}: Readonly<{ order: Order; onTrack: (token: string) => void }>) {
  const shipments = order.shipments ?? [];
  if (shipments.length === 0) {
    return null;
  }
  return (
    <View style={styles.shipments}>
      <Text style={styles.sectionTitle}>Shipments</Text>
      {shipments.map(shipment => (
        <ShipmentRow
          key={shipment.tracking_token}
          shipment={shipment}
          onTrack={() => onTrack(shipment.tracking_token)}
        />
      ))}
    </View>
  );
}

interface OrderCancelActionsProps {
  order: Order;
  cancelDisabled: boolean;
  onCancel: (order: Order) => void;
}

/** Cancel here until approval; after that, call EduCard. */
export function OrderCancelActions({
  order,
  cancelDisabled,
  onCancel,
}: Readonly<OrderCancelActionsProps>) {
  const { data: appInfo } = useAppInfo();
  const supportPhone = appInfo?.support_phone;
  const callToCancel = CALL_TO_CANCEL.has(order.status);
  return (
    <>
      {order.can_cancel && (
        <View style={styles.actions}>
          <Text style={[styles.meta, styles.flex]}>
            You can cancel until you approve the order.
          </Text>
          <TouchableOpacity
            style={styles.actionButton}
            disabled={cancelDisabled}
            onPress={() => onCancel(order)}
          >
            <Text style={styles.actionText}>Cancel order</Text>
          </TouchableOpacity>
        </View>
      )}

      {callToCancel && (
        <TouchableOpacity
          style={styles.callRow}
          disabled={!supportPhone}
          onPress={() => supportPhone && Linking.openURL(`tel:${supportPhone}`)}
        >
          <Phone size={14} color="#6b7280" />
          <Text style={[styles.meta, styles.flex]}>
            Approved orders can't be cancelled here. To cancel, call EduCard
            {supportPhone ? ` on ${supportPhone}` : ''}.
          </Text>
        </TouchableOpacity>
      )}
    </>
  );
}

/**
 * Cancelling an order: `requestCancel(order)` opens the dialog (with an optional
 * reason); render `dialog` once on the screen.
 */
export function useCancelOrder() {
  const updateStatus = useUpdateOrderStatus();
  const [cancelling, setCancelling] = useState<Order | null>(null);

  const handleCancel = (order: Order, reason: string) => {
    updateStatus.mutate(
      { publicId: order.public_id, status: ORDER_STATUS.CANCELLED, reason },
      {
        onSuccess: () => {
          setCancelling(null);
          showToast('success', `Order ${order.order_number} cancelled`);
        },
        onError: error =>
          showToast(
            'error',
            getErrorMessage(error, 'Could not cancel this order'),
          ),
      },
    );
  };

  const dialog = (
    <ReasonDialog
      visible={cancelling !== null}
      title={`Cancel order ${cancelling?.order_number ?? ''}?`}
      message="EduCard will stop working on it. This cannot be undone. The school admins, the class teachers and EduCard are emailed."
      confirmText="Cancel order"
      cancelText="Keep order"
      destructive
      isLoading={updateStatus.isPending}
      onCancel={() => setCancelling(null)}
      onConfirm={reason => cancelling && handleCancel(cancelling, reason)}
    />
  );

  return {
    requestCancel: setCancelling,
    isPending: updateStatus.isPending,
    dialog,
  };
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  meta: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  link: { fontSize: 12, fontWeight: '600', color: '#2563eb', marginTop: 4 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 12, fontWeight: '600' },
  stepText: { fontSize: 12, fontWeight: '600', color: '#374151' },
  hint: { fontSize: 12, color: '#6b7280', marginTop: 2, marginBottom: 6 },
  cancelledBox: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  cancelledTitle: { fontSize: 13, fontWeight: '700', color: '#991b1b' },
  cancelledMeta: { fontSize: 12, color: '#b91c1c', marginTop: 2 },
  cancelledReason: {
    fontSize: 12,
    color: '#7f1d1d',
    fontStyle: 'italic',
    marginTop: 4,
  },
  line: { marginTop: 4 },
  lineDetailed: {
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  lineRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  lineText: { fontSize: 13, color: '#4b5563' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    marginTop: 10,
    paddingTop: 10,
  },
  totalLabel: { fontSize: 14, color: '#6b7280' },
  totalValue: { fontSize: 15, fontWeight: '700', color: '#111827' },
  shipments: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    marginTop: 10,
    paddingTop: 10,
    gap: 8,
  },
  sectionTitle: { fontSize: 13, fontWeight: '600', color: '#374151' },
  shipment: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    padding: 8,
  },
  qr: { backgroundColor: '#fff', padding: 2, borderRadius: 6 },
  shipmentNumber: { fontSize: 13, fontWeight: '700', color: '#111827' },
  shipmentStatus: { fontSize: 12, fontWeight: '600', color: '#2563eb' },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  trackLink: { fontSize: 13, fontWeight: '600', color: '#2563eb' },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 12,
  },
  callRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  actionText: { fontSize: 13, fontWeight: '600', color: '#ef4444' },
});
