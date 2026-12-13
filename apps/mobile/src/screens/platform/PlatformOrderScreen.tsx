/**
 * One store order: progress, items, shipments and the school. EduCard admins move it
 * along (status steps, proofs, shipments, cancel) and record shipment checkpoints;
 * agents follow it read-only. ID card proof checking and printing stay on the web
 * console, where the cards can be reviewed at full size.
 */

import {
  ORDER_CANCEL_PLACEHOLDER,
  formatDateTime,
  orderCancelMessage,
  type PlatformOrderDetail,
  type PlatformOrderLine,
  type PlatformShipment,
} from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { Check, MapPin } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { ReasonDialog } from '@/components/common/ReasonDialog';
import {
  InfoRow,
  PillBadge,
  PlatformDetailScreen,
  Section,
  useOrderAction,
  usePlatformOrder,
  usePlatformRole,
  useShipmentEvent,
} from '@/features/platform';
import {
  PLATFORM_PRIMARY,
  platformStyles,
} from '@/features/platform/components/platform-styles';
import { formatCurrency, formatDate } from '@/features/store';
import { ShipmentUpdateForm } from '@/features/store/components/ShipmentUpdateForm';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';

const STEP_COLORS = {
  done: '#0d9488',
  current: PLATFORM_PRIMARY,
  todo: '#cbd5e1',
};

function Steps({ steps }: Readonly<{ steps: PlatformOrderDetail['steps'] }>) {
  return (
    <View style={styles.steps}>
      {steps.map((step, index) => (
        <View key={step.status} style={styles.step}>
          <View
            style={[
              styles.stepDot,
              { backgroundColor: STEP_COLORS[step.state] },
            ]}
          >
            {step.state === 'done' ? (
              <Check size={12} color="#fff" strokeWidth={3} />
            ) : (
              <Text style={styles.stepNumber}>{index + 1}</Text>
            )}
          </View>
          <Text
            style={[
              styles.stepLabel,
              step.state === 'todo' && styles.stepLabelTodo,
            ]}
          >
            {step.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Status steps, proofs, shipment and cancel buttons (admins only). */
function OrderActions({
  order,
  action,
  onCancel,
}: Readonly<{
  order: PlatformOrderDetail;
  action: ReturnType<typeof useOrderAction>;
  onCancel: () => void;
}>) {
  const busy = action.isPending;
  const proofs = order.unsent_proofs;
  return (
    <View style={platformStyles.actions}>
      {order.status_actions.map(option => (
        <TouchableOpacity
          key={option.value}
          style={[platformStyles.button, busy && platformStyles.disabled]}
          disabled={busy}
          onPress={() =>
            action.mutate({ kind: 'status', target: option.value })
          }
        >
          <Text style={platformStyles.buttonText}>{option.label}</Text>
        </TouchableOpacity>
      ))}
      {proofs > 0 ? (
        <TouchableOpacity
          style={platformStyles.outlineButton}
          disabled={busy}
          onPress={() => action.mutate({ kind: 'send_all_proofs' })}
        >
          <Text style={platformStyles.outlineButtonText}>
            Send {proofs} proof{proofs === 1 ? '' : 's'} for approval
          </Text>
        </TouchableOpacity>
      ) : null}
      {order.can_ship ? (
        <TouchableOpacity
          style={platformStyles.outlineButton}
          disabled={busy}
          onPress={() => action.mutate({ kind: 'ship' })}
        >
          <Text style={platformStyles.outlineButtonText}>Create shipment</Text>
        </TouchableOpacity>
      ) : null}
      {order.cancel.allowed ? (
        <TouchableOpacity
          style={platformStyles.dangerButton}
          disabled={busy}
          onPress={onCancel}
        >
          <Text style={platformStyles.dangerButtonText}>Cancel order</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

function LineCard({
  line,
  canSendProof,
  onSendProof,
}: Readonly<{
  line: PlatformOrderLine;
  canSendProof: boolean;
  onSendProof: () => void;
}>) {
  const card = line.card;
  const details = [
    line.class_name,
    line.audience,
    line.design && `Design: ${line.design}`,
    line.book_set,
  ].filter(Boolean);
  return (
    <View style={styles.line}>
      <View style={platformStyles.cardTop}>
        <View style={platformStyles.cardBody}>
          <Text style={platformStyles.title}>
            {line.product_name} × {line.quantity}
          </Text>
          {details.length > 0 ? (
            <Text style={platformStyles.meta}>{details.join(' · ')}</Text>
          ) : null}
        </View>
        <Text style={platformStyles.title}>
          {formatCurrency(line.line_total)}
        </Text>
      </View>
      {card ? (
        <View style={platformStyles.badges}>
          <PillBadge label={card.proof_label} pill={card.proof_style} />
          {card.counts ? (
            <Text style={platformStyles.meta}>
              {card.counts.students} students
              {card.counts.attention > 0
                ? ` · ${card.counts.attention} need attention`
                : ''}
            </Text>
          ) : null}
        </View>
      ) : null}
      {canSendProof && card?.proof_version === null ? (
        <TouchableOpacity
          style={[platformStyles.outlineButton, styles.selfStart]}
          onPress={onSendProof}
        >
          <Text style={platformStyles.outlineButtonText}>Send proof</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

function ShipmentCard({
  shipment,
  canAct,
}: Readonly<{ shipment: PlatformShipment; canAct: boolean }>) {
  const update = useShipmentEvent();
  const carrier = [
    shipment.carrier_name,
    shipment.carrier_reference && `(${shipment.carrier_reference})`,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <View style={styles.line}>
      <View style={platformStyles.cardTop}>
        <SvgXml xml={shipment.qr_svg} width={56} height={56} />
        <View style={platformStyles.cardBody}>
          <Text style={platformStyles.title}>{shipment.shipment_number}</Text>
          <Text style={platformStyles.meta}>
            {shipment.units} item{shipment.units === 1 ? '' : 's'}
            {carrier ? ` · ${carrier}` : ''}
          </Text>
          {shipment.current_location ? (
            <View style={styles.location}>
              <MapPin size={12} color="#64748b" />
              <Text style={platformStyles.meta}>
                {shipment.current_location}
              </Text>
            </View>
          ) : null}
          <Text style={platformStyles.meta}>
            {shipment.delivered_at
              ? `Delivered ${formatDate(shipment.delivered_at)}`
              : `Expected ${
                  formatDate(shipment.expected_delivery_date) ||
                  'date to be confirmed'
                }`}
          </Text>
        </View>
        <PillBadge label={shipment.status_label} pill={shipment.pill} />
      </View>
      {canAct ? (
        <ShipmentUpdateForm
          nextStatuses={shipment.next_statuses}
          currentStatus={shipment.status}
          isPending={update.isPending}
          color={PLATFORM_PRIMARY}
          onSubmit={(payload, done) =>
            update.mutate(
              { id: shipment.public_id, payload },
              { onSuccess: done },
            )
          }
        />
      ) : null}
    </View>
  );
}

export default function PlatformOrderScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const { params } =
    useRoute<RouteProp<SharedStackParamList, 'PlatformOrder'>>();
  const { isAdmin } = usePlatformRole();
  const {
    data: order,
    isLoading,
    isRefetching,
    refetch,
  } = usePlatformOrder(params.id);
  const action = useOrderAction(params.id);
  const [cancelling, setCancelling] = useState(false);

  return (
    <PlatformDetailScreen
      title={order ? `Order ${order.order_number}` : 'Order'}
      subtitle={order?.organization.name}
      isLoading={isLoading}
      notFound={!order}
      notFoundMessage="Order not found"
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
    >
      {order ? (
        <>
          <View style={platformStyles.cardTop}>
            <PillBadge label={order.status_label} pill={order.status_pill} />
            <Text style={[platformStyles.meta, platformStyles.cardBody]}>
              Placed {formatDateTime(order.placed_at)}
              {order.placed_by ? ` by ${order.placed_by}` : ''} ·{' '}
              {formatCurrency(order.total_amount)}
            </Text>
          </View>

          {order.cancellation ? (
            <Text style={styles.cancelled}>
              Cancelled
              {order.cancellation.by ? ` by ${order.cancellation.by}` : ''}
              {order.cancellation.at
                ? ` · ${formatDateTime(order.cancellation.at)}`
                : ''}
              {order.cancellation.reason
                ? `\n“${order.cancellation.reason}”`
                : ''}
            </Text>
          ) : null}

          <Section title="Progress">
            <Steps steps={order.steps} />
            {isAdmin ? (
              <OrderActions
                order={order}
                action={action}
                onCancel={() => setCancelling(true)}
              />
            ) : null}
            {order.ship_hint ? (
              <Text style={platformStyles.meta}>{order.ship_hint}</Text>
            ) : null}
          </Section>

          <Section
            title="Items"
            hint={
              order.with_approval
                ? 'ID card lines need the school’s approval before printing. Check proofs and print on the web console.'
                : undefined
            }
          >
            {order.lines.map(line => (
              <LineCard
                key={line.id}
                line={line}
                canSendProof={isAdmin && order.proof_open}
                onSendProof={() =>
                  action.mutate({ kind: 'send_proof', item: line.id })
                }
              />
            ))}
          </Section>

          <Section title="Shipments">
            {order.shipments.length === 0 ? (
              <Text style={platformStyles.meta}>No shipments yet.</Text>
            ) : (
              order.shipments.map(shipment => (
                <ShipmentCard
                  key={shipment.public_id}
                  shipment={shipment}
                  canAct={isAdmin}
                />
              ))
            )}
          </Section>

          <Section title="School">
            <InfoRow label="Name" value={order.organization.name} />
            <InfoRow label="Phone" value={order.organization.phone} />
            <InfoRow label="Email" value={order.organization.email} />
            <InfoRow label="Address" value={order.organization.address} />
            <TouchableOpacity
              style={platformStyles.outlineButton}
              onPress={() =>
                navigation.navigate('PlatformSchool', {
                  id: order.organization.public_id,
                })
              }
            >
              <Text style={platformStyles.outlineButtonText}>
                Open school profile
              </Text>
            </TouchableOpacity>
          </Section>

          {order.notes ? (
            <Section title="School's notes">
              <Text style={platformStyles.body}>{order.notes}</Text>
            </Section>
          ) : null}

          <ReasonDialog
            visible={cancelling}
            title={`Cancel ${order.order_number}?`}
            message={orderCancelMessage(order.cancel)}
            confirmText="Cancel order"
            cancelText="Keep order"
            placeholder={ORDER_CANCEL_PLACEHOLDER}
            required={order.cancel.after_approval}
            destructive
            isLoading={action.isPending}
            onCancel={() => setCancelling(false)}
            onConfirm={reason =>
              action.mutate(
                { kind: 'status', target: 'cancelled', reason },
                { onSuccess: () => setCancelling(false) },
              )
            }
          />
        </>
      ) : null}
    </PlatformDetailScreen>
  );
}

const styles = StyleSheet.create({
  steps: { gap: 8 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumber: { fontSize: 11, fontWeight: '700', color: '#fff' },
  stepLabel: { fontSize: 13, fontWeight: '600', color: '#0f172a' },
  stepLabelTodo: { color: '#94a3b8' },
  line: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    padding: 10,
    gap: 8,
  },
  location: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  selfStart: { alignSelf: 'flex-start' },
  cancelled: {
    fontSize: 13,
    color: '#be123c',
    backgroundColor: '#fff1f2',
    borderColor: '#fecdd3',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
  },
});
