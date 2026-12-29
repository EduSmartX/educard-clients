/**
 * One store order, in three tabs under a summary card: Overview (the progress timeline
 * and what needs doing next), Items (the lines and the order total) and Shipments &
 * School (deliveries and where they go). EduCard admins move the order along (status
 * steps, shipments; cancel is in the ⋮ menu) and record shipment checkpoints. Admins and
 * agents both review ID card lines (open a line to check cards and send proofs).
 */

import {
  ORDER_CANCEL_PLACEHOLDER,
  countOf,
  formatDate,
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
import {
  ArrowRight,
  Building2,
  Check,
  ChevronRight,
  Clock,
  Mail,
  MapPin,
  Phone,
  Send,
  Truck,
  XCircle,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { ImageViewerModal } from '@/components/common/ImageViewerModal';
import { ReasonDialog } from '@/components/common/ReasonDialog';
import { getMediaUrl } from '@/constants/config';
import {
  OverflowMenu,
  PillBadge,
  PillTabs,
  PlatformDetailScreen,
  Section,
  TONE_COLORS,
  useOrderAction,
  usePlatformOrder,
  usePlatformRole,
  useShipmentEvent,
  type OverflowAction,
  type PillTab,
} from '@/features/platform';
import {
  PLATFORM_PRIMARY,
  platformStyles,
} from '@/features/platform/components/platform-styles';
import { formatCurrency } from '@/features/store';
import { ShipmentUpdateForm } from '@/features/store/components/ShipmentUpdateForm';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';

type Tab = 'overview' | 'items' | 'delivery';
type OrderAction = ReturnType<typeof useOrderAction>;

const STEP_COLORS = {
  done: '#0d9488',
  current: PLATFORM_PRIMARY,
  todo: '#cbd5e1',
};

const STEP_CAPTIONS = {
  done: 'Completed',
  current: 'In progress',
  todo: 'Upcoming',
};

/** Students across the ID card lines whose cards need fixing before the proof. */
function attentionCount(order: PlatformOrderDetail): number {
  return order.lines.reduce(
    (total, line) => total + (line.card?.counts?.attention ?? 0),
    0,
  );
}

// Summary -------------------------------------------------------------------------

function SummaryCard({ order }: Readonly<{ order: PlatformOrderDetail }>) {
  const placed = order.placed_by
    ? `${formatDateTime(order.placed_at)} by ${order.placed_by}`
    : formatDateTime(order.placed_at);
  return (
    <View style={[platformStyles.card, styles.summary]}>
      <View style={styles.summaryCell}>
        <Text style={styles.summaryLabel}>Status</Text>
        <PillBadge label={order.status_label} pill={order.status_pill} />
      </View>
      <View style={[styles.summaryCell, styles.summaryPlaced]}>
        <Text style={styles.summaryLabel}>Placed</Text>
        <Text style={styles.summaryValue} numberOfLines={2}>
          {placed}
        </Text>
      </View>
      <View style={[styles.summaryCell, styles.summaryTotal]}>
        <Text style={styles.summaryLabel}>Total</Text>
        <Text style={styles.total}>{formatCurrency(order.total_amount)}</Text>
      </View>
    </View>
  );
}

function CancelledNotice({ order }: Readonly<{ order: PlatformOrderDetail }>) {
  const { cancellation } = order;
  if (!cancellation) {
    return null;
  }
  const who = cancellation.by ? ` by ${cancellation.by}` : '';
  const when = cancellation.at ? ` · ${formatDateTime(cancellation.at)}` : '';
  return (
    <View style={styles.cancelled}>
      <XCircle size={18} color={TONE_COLORS.rose.text} />
      <View style={platformStyles.cardBody}>
        <Text style={styles.cancelledTitle}>
          Cancelled{who}
          {when}
        </Text>
        {cancellation.reason ? (
          <Text style={styles.cancelledText}>“{cancellation.reason}”</Text>
        ) : null}
      </View>
    </View>
  );
}

// Overview ------------------------------------------------------------------------

function Timeline({
  steps,
}: Readonly<{ steps: PlatformOrderDetail['steps'] }>) {
  return (
    <View>
      {steps.map((step, index) => {
        const last = index === steps.length - 1;
        return (
          <View key={step.status} style={styles.step}>
            <View style={styles.stepRail}>
              <View
                style={[
                  styles.stepDot,
                  { backgroundColor: STEP_COLORS[step.state] },
                ]}
              >
                {step.state === 'done' ? (
                  <Check size={13} color="#fff" strokeWidth={3} />
                ) : (
                  <Text style={styles.stepNumber}>{index + 1}</Text>
                )}
              </View>
              {last ? null : (
                <View
                  style={[
                    styles.stepLine,
                    step.state === 'done' && styles.stepLineDone,
                  ]}
                />
              )}
            </View>
            <View style={[styles.stepText, last && styles.stepTextLast]}>
              <Text
                style={[
                  styles.stepLabel,
                  step.state === 'todo' && styles.stepLabelTodo,
                ]}
              >
                {step.label}
              </Text>
              <Text
                style={[
                  styles.stepCaption,
                  { color: STEP_COLORS[step.state] },
                  step.state === 'todo' && styles.stepCaptionTodo,
                ]}
              >
                {STEP_CAPTIONS[step.state]}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

interface NextStep {
  title: string;
  detail: string;
  toItems: boolean;
  /** True when it is on us (fix, send, move along); false when waiting on others. */
  required: boolean;
}

/** What happens next, worked out from the order; null when nothing is left. */
function nextAction(
  order: PlatformOrderDetail,
  isAdmin: boolean,
  canWorkCards: boolean,
): NextStep | null {
  if (order.cancellation) {
    return null;
  }
  const attention = attentionCount(order);
  if (canWorkCards && attention > 0) {
    const students = countOf(attention, 'student');
    return {
      title: 'Fix the ID cards',
      detail: `${students} need attention before the proof goes to the school.`,
      toItems: true,
      required: true,
    };
  }
  if (canWorkCards && order.unsent_proofs > 0) {
    const proofs = countOf(order.unsent_proofs, 'proof');
    return {
      title: 'Send the ID card proofs',
      detail: `${proofs} ready to send for the school’s approval.`,
      toItems: true,
      required: true,
    };
  }
  if (isAdmin && (order.status_actions.length > 0 || order.can_ship)) {
    return {
      title: 'Move the order along',
      detail: order.ship_hint || 'Update the status when the work is done.',
      toItems: false,
      required: true,
    };
  }
  // Nothing for us to do: say where the order stands (e.g. with the school).
  const current = order.steps.find(step => step.state === 'current');
  if (current && order.ship_hint) {
    return {
      title: current.label,
      detail: order.ship_hint,
      toItems: order.lines.some(line => line.card),
      required: false,
    };
  }
  return null;
}

/** On us: an amber "Next action required"; waiting on others: a calm blue note. */
function NextActionCard({
  order,
  action,
  isAdmin,
  canWorkCards,
  onItems,
}: Readonly<{
  order: PlatformOrderDetail;
  action: OrderAction;
  isAdmin: boolean;
  canWorkCards: boolean;
  onItems: () => void;
}>) {
  const next = nextAction(order, isAdmin, canWorkCards);
  if (!next) {
    return null;
  }
  const busy = action.isPending;
  const proofs = canWorkCards ? order.unsent_proofs : 0;
  const statusActions = isAdmin ? order.status_actions : [];
  const tone = next.required ? TONE_COLORS.amber : TONE_COLORS.blue;
  const Icon = next.required ? Zap : Clock;
  return (
    <View
      style={[
        styles.next,
        { borderColor: tone.border, backgroundColor: tone.bg },
      ]}
    >
      <View style={platformStyles.cardTop}>
        <View style={styles.nextIcon}>
          <Icon size={16} color={tone.text} />
        </View>
        <View style={platformStyles.cardBody}>
          <Text style={[styles.nextEyebrow, { color: tone.text }]}>
            {next.required ? 'Next action required' : 'What’s next'}
          </Text>
          <Text style={platformStyles.title}>{next.title}</Text>
        </View>
      </View>
      <Text style={styles.nextDetail}>{next.detail}</Text>
      <View style={platformStyles.actions}>
        {next.toItems ? (
          <TouchableOpacity
            style={[platformStyles.button, styles.iconButton]}
            onPress={onItems}
          >
            <Text style={platformStyles.buttonText}>Go to Items</Text>
            <ArrowRight size={15} color="#fff" />
          </TouchableOpacity>
        ) : null}
        {proofs > 0 ? (
          <TouchableOpacity
            style={[
              platformStyles.outlineButton,
              styles.iconButton,
              busy && platformStyles.disabled,
            ]}
            disabled={busy}
            onPress={() => action.mutate({ kind: 'send_all_proofs' })}
          >
            <Send size={14} color={PLATFORM_PRIMARY} />
            <Text style={platformStyles.outlineButtonText}>
              Send {countOf(proofs, 'proof')}
            </Text>
          </TouchableOpacity>
        ) : null}
        {statusActions.map(option => (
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
        {isAdmin && order.can_ship ? (
          <TouchableOpacity
            style={[
              platformStyles.outlineButton,
              styles.iconButton,
              busy && platformStyles.disabled,
            ]}
            disabled={busy}
            onPress={() => action.mutate({ kind: 'ship' })}
          >
            <Truck size={14} color={PLATFORM_PRIMARY} />
            <Text style={platformStyles.outlineButtonText}>
              Create shipment
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

function OverviewTab({
  order,
  action,
  isAdmin,
  canWorkCards,
  onItems,
}: Readonly<{
  order: PlatformOrderDetail;
  action: OrderAction;
  isAdmin: boolean;
  canWorkCards: boolean;
  onItems: () => void;
}>) {
  return (
    <>
      <NextActionCard
        order={order}
        action={action}
        isAdmin={isAdmin}
        canWorkCards={canWorkCards}
        onItems={onItems}
      />
      <Section title="Order progress">
        <Timeline steps={order.steps} />
      </Section>
      {order.notes ? (
        <Section title="School's notes">
          <Text style={platformStyles.body}>{order.notes}</Text>
        </Section>
      ) : null}
    </>
  );
}

// Items ---------------------------------------------------------------------------

/** The school's own picture of the product (tap to enlarge) beside the line's name. */
function LineHeading({ line }: Readonly<{ line: PlatformOrderLine }>) {
  const [viewingImage, setViewingImage] = useState(false);
  const details = [
    line.class_name,
    line.audience,
    line.design && `Design: ${line.design}`,
    line.book_set,
  ].filter(Boolean);
  const schoolImage = getMediaUrl(line.school_image?.url);
  return (
    <View style={styles.lineTop}>
      {schoolImage ? (
        <TouchableOpacity
          onPress={() => setViewingImage(true)}
          accessibilityLabel={`${line.school_image?.label}: ${line.product_name}`}
        >
          <Image source={{ uri: schoolImage }} style={styles.lineImage} />
        </TouchableOpacity>
      ) : null}
      <View style={platformStyles.cardBody}>
        <Text style={platformStyles.title}>{line.product_name}</Text>
        {details.length > 0 ? (
          <Text style={platformStyles.meta}>{details.join(' · ')}</Text>
        ) : null}
        {line.school_image ? (
          <Text style={styles.lineImageLabel}>{line.school_image.label}</Text>
        ) : null}
      </View>
      <Text style={styles.lineTotal}>{formatCurrency(line.line_total)}</Text>
      <ImageViewerModal
        visible={viewingImage}
        uri={schoolImage}
        title={line.school_image?.label}
        onClose={() => setViewingImage(false)}
      />
    </View>
  );
}

function LineCard({
  line,
  canSendProof,
  onSendProof,
  onReview,
}: Readonly<{
  line: PlatformOrderLine;
  canSendProof: boolean;
  onSendProof: () => void;
  onReview: (() => void) | undefined;
}>) {
  const card = line.card;
  const showSendProof = canSendProof && card?.proof_version === null;
  return (
    <View style={platformStyles.card}>
      <LineHeading line={line} />
      <Text style={platformStyles.meta}>
        {line.quantity} × {formatCurrency(line.unit_price)}
      </Text>
      {line.school_details.length > 0 ? (
        <View style={styles.lineDetails}>
          {line.school_details.map(detail => (
            <Text
              key={`${detail.label}-${detail.value}`}
              style={platformStyles.meta}
            >
              {detail.label}:{' '}
              <Text style={styles.lineDetailValue}>{detail.value}</Text>
            </Text>
          ))}
        </View>
      ) : null}
      {card ? (
        <View style={[platformStyles.badges, styles.lineBadges]}>
          <PillBadge label={card.proof_label} pill={card.proof_style} />
          {card.counts ? (
            <Text style={platformStyles.meta}>
              {countOf(card.counts.students, 'student')}
              {card.counts.attention > 0
                ? ` · ${card.counts.attention} need attention`
                : ''}
            </Text>
          ) : null}
        </View>
      ) : null}
      {onReview || showSendProof ? (
        <View style={platformStyles.actions}>
          {onReview ? (
            <TouchableOpacity
              style={[platformStyles.button, styles.iconButton]}
              onPress={onReview}
            >
              <Text style={platformStyles.buttonText}>Review ID cards</Text>
              <ChevronRight size={16} color="#fff" />
            </TouchableOpacity>
          ) : null}
          {showSendProof ? (
            <TouchableOpacity
              style={platformStyles.outlineButton}
              onPress={onSendProof}
            >
              <Text style={platformStyles.outlineButtonText}>Send proof</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function ItemsTab({
  order,
  action,
  canWorkCards,
  onReview,
}: Readonly<{
  order: PlatformOrderDetail;
  action: OrderAction;
  canWorkCards: boolean;
  onReview: (line: PlatformOrderLine) => void;
}>) {
  const units = order.lines.reduce((total, line) => total + line.quantity, 0);
  return (
    <>
      {order.with_approval ? (
        <Text style={platformStyles.meta}>
          ID card lines need the school’s approval before printing. Open a line
          to check each card and send the proof.
        </Text>
      ) : null}
      {order.lines.map(line => (
        <LineCard
          key={line.id}
          line={line}
          canSendProof={canWorkCards && order.proof_open}
          onSendProof={() =>
            action.mutate({ kind: 'send_proof', item: line.id })
          }
          onReview={line.card ? () => onReview(line) : undefined}
        />
      ))}
      <View style={styles.footer}>
        <View>
          <Text style={styles.footerLabel}>Order total</Text>
          <Text style={platformStyles.meta}>
            {countOf(order.lines.length, 'line')} · {countOf(units, 'item')}
          </Text>
        </View>
        <Text style={styles.footerTotal}>
          {formatCurrency(order.total_amount)}
        </Text>
      </View>
    </>
  );
}

// Shipments & School --------------------------------------------------------------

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
  const expected =
    formatDate(shipment.expected_delivery_date) || 'date to be confirmed';
  return (
    <View style={platformStyles.card}>
      <View style={platformStyles.cardTop}>
        <SvgXml xml={shipment.qr_svg} width={56} height={56} />
        <View style={platformStyles.cardBody}>
          <Text style={platformStyles.title}>{shipment.shipment_number}</Text>
          <Text style={platformStyles.meta}>
            {countOf(shipment.units, 'item')}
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
              : `Expected ${expected}`}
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
          withExpectedDate
          currentExpectedDate={shipment.expected_delivery_date}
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

/** A label / value line with an icon; nothing when the value is empty. */
function ContactRow({
  icon: Icon,
  label,
  value,
}: Readonly<{ icon: LucideIcon; label: string; value: string }>) {
  if (!value) {
    return null;
  }
  return (
    <View style={styles.contact}>
      <View style={styles.contactIcon}>
        <Icon size={15} color={TONE_COLORS.teal.text} />
      </View>
      <View style={platformStyles.cardBody}>
        <Text style={platformStyles.meta}>{label}</Text>
        <Text style={styles.contactValue}>{value}</Text>
      </View>
    </View>
  );
}

function DeliveryTab({
  order,
  action,
  isAdmin,
  canUpdateShipments,
  onSchool,
}: Readonly<{
  order: PlatformOrderDetail;
  action: OrderAction;
  isAdmin: boolean;
  /** EduCard admins and the school's agent record where each parcel is. */
  canUpdateShipments: boolean;
  onSchool: () => void;
}>) {
  const school = order.organization;
  return (
    <>
      <Text style={styles.heading}>Shipments</Text>
      {order.shipments.length === 0 ? (
        <View style={[platformStyles.card, styles.empty]}>
          <View style={styles.emptyIcon}>
            <Truck size={22} color="#94a3b8" />
          </View>
          <Text style={platformStyles.title}>No shipments yet</Text>
          <Text style={[platformStyles.meta, styles.emptyText]}>
            {order.ship_hint ||
              'Shipments show here once the order is packed and sent.'}
          </Text>
          {isAdmin && order.can_ship ? (
            <TouchableOpacity
              style={[
                platformStyles.button,
                styles.iconButton,
                action.isPending && platformStyles.disabled,
              ]}
              disabled={action.isPending}
              onPress={() => action.mutate({ kind: 'ship' })}
            >
              <Truck size={14} color="#fff" />
              <Text style={platformStyles.buttonText}>Create shipment</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : (
        order.shipments.map(shipment => (
          <ShipmentCard
            key={shipment.public_id}
            shipment={shipment}
            canAct={canUpdateShipments}
          />
        ))
      )}

      <Section
        title="School & delivery details"
        icon={Building2}
        iconColor={TONE_COLORS.teal.text}
      >
        <ContactRow icon={Building2} label="School" value={school.name} />
        <ContactRow icon={Phone} label="Phone" value={school.phone} />
        <ContactRow icon={Mail} label="Email" value={school.email} />
        <ContactRow
          icon={MapPin}
          label="Delivery address"
          value={school.address}
        />
        <TouchableOpacity
          style={[platformStyles.outlineButton, styles.schoolButton]}
          onPress={onSchool}
        >
          <Text style={platformStyles.outlineButtonText}>
            Open school profile
          </Text>
          <ArrowRight size={15} color={PLATFORM_PRIMARY} />
        </TouchableOpacity>
      </Section>
    </>
  );
}

// Screen --------------------------------------------------------------------------

export default function PlatformOrderScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const { params } =
    useRoute<RouteProp<SharedStackParamList, 'PlatformOrder'>>();
  const { isAdmin, isAgent } = usePlatformRole();
  const canWorkCards = isAdmin || isAgent;
  const {
    data: order,
    isLoading,
    isRefetching,
    refetch,
  } = usePlatformOrder(params.id);
  const action = useOrderAction(params.id);
  const [tab, setTab] = useState<Tab>('overview');
  const [cancelling, setCancelling] = useState(false);

  const tabs: PillTab<Tab>[] = [
    { value: 'overview', label: 'Overview' },
    {
      value: 'items',
      label: order ? `Items (${order.lines.length})` : 'Items',
    },
    { value: 'delivery', label: 'Shipments & School' },
  ];
  const menu: OverflowAction[] = [];
  if (isAdmin && order?.cancel.allowed) {
    menu.push({
      key: 'cancel',
      label: 'Cancel order',
      icon: XCircle,
      destructive: true,
      onPress: () => setCancelling(true),
    });
  }

  return (
    <PlatformDetailScreen
      title={order ? `Order ${order.order_number}` : 'Order'}
      subtitle={order?.organization.name}
      isLoading={isLoading}
      notFound={!order}
      notFoundMessage="Order not found"
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
      headerRight={
        menu.length > 0 ? (
          <OverflowMenu actions={menu} title={order?.order_number} />
        ) : undefined
      }
    >
      {order ? (
        <>
          <SummaryCard order={order} />
          <CancelledNotice order={order} />
          <PillTabs tabs={tabs} value={tab} onChange={setTab} />

          {tab === 'overview' ? (
            <OverviewTab
              order={order}
              action={action}
              isAdmin={isAdmin}
              canWorkCards={canWorkCards}
              onItems={() => setTab('items')}
            />
          ) : null}
          {tab === 'items' ? (
            <ItemsTab
              order={order}
              action={action}
              canWorkCards={canWorkCards}
              onReview={line =>
                navigation.navigate('PlatformOrderLine', {
                  orderId: order.public_id,
                  itemId: line.id,
                })
              }
            />
          ) : null}
          {tab === 'delivery' ? (
            <DeliveryTab
              order={order}
              action={action}
              isAdmin={isAdmin}
              canUpdateShipments={canWorkCards}
              onSchool={() =>
                navigation.navigate('PlatformSchool', {
                  id: order.organization.public_id,
                })
              }
            />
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
  summary: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  summaryCell: { gap: 4 },
  summaryPlaced: { flex: 1, minWidth: 0 },
  summaryTotal: { alignItems: 'flex-end' },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94a3b8',
    textTransform: 'uppercase',
  },
  summaryValue: { fontSize: 12, fontWeight: '600', color: '#334155' },
  total: { fontSize: 17, fontWeight: '800', color: PLATFORM_PRIMARY },
  cancelled: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: TONE_COLORS.rose.border,
    backgroundColor: TONE_COLORS.rose.bg,
  },
  cancelledTitle: { fontSize: 13, fontWeight: '700', color: '#be123c' },
  cancelledText: { fontSize: 13, color: '#be123c', marginTop: 2 },
  step: { flexDirection: 'row', gap: 12 },
  stepRail: { alignItems: 'center', width: 24 },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLine: {
    flex: 1,
    width: 2,
    minHeight: 18,
    backgroundColor: '#e2e8f0',
    marginVertical: 2,
  },
  stepLineDone: { backgroundColor: STEP_COLORS.done },
  stepNumber: { fontSize: 11, fontWeight: '700', color: '#fff' },
  stepText: { flex: 1, paddingBottom: 14, paddingTop: 2 },
  stepTextLast: { paddingBottom: 0 },
  stepLabel: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  stepLabelTodo: { color: '#94a3b8', fontWeight: '600' },
  stepCaption: { fontSize: 12, fontWeight: '600', marginTop: 1 },
  stepCaptionTodo: { color: '#94a3b8' },
  next: {
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  nextIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  nextEyebrow: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  nextDetail: { fontSize: 13, color: '#334155', lineHeight: 19 },
  iconButton: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  lineTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  lineImage: {
    width: 64,
    height: 64,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  lineImageLabel: { fontSize: 11, fontWeight: '600', color: '#0f766e' },
  lineDetails: {
    marginTop: 8,
    gap: 2,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
  },
  lineDetailValue: { fontWeight: '600', color: '#1e293b' },
  lineTotal: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  lineBadges: { alignItems: 'center' },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: TONE_COLORS.violet.border,
    backgroundColor: TONE_COLORS.violet.bg,
  },
  footerLabel: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  footerTotal: { fontSize: 20, fontWeight: '800', color: PLATFORM_PRIMARY },
  heading: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  location: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  empty: { alignItems: 'center', paddingVertical: 22 },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f1f5f9',
  },
  emptyText: { textAlign: 'center' },
  contact: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  contactIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: TONE_COLORS.teal.bg,
  },
  contactValue: { fontSize: 14, fontWeight: '600', color: '#0f172a' },
  schoolButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
});
