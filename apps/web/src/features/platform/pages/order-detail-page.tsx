import { useState } from 'react';
import { generatePath, useNavigate, useParams } from 'react-router-dom';
import {
  Ban,
  Building2,
  ClipboardList,
  ExternalLink,
  Mail,
  MapPin,
  Package,
  Phone,
  Send,
  StickyNote,
  Truck,
  XCircle,
} from 'lucide-react';
import { ORDER_CANCEL_PLACEHOLDER, orderCancelMessage } from '@educard/shared';
import { ROUTES } from '@/constants/app-config';
import { useRole } from '@/hooks/use-role';
import { ReasonDialog } from '../components/common';
import {
  BackLink,
  ConsoleButton as Button,
  ConsoleHeader,
  EmptyState,
  PageSkeleton,
  PillBadge,
  SectionCard,
} from '../components/console';
import { OrderLineCard } from '../components/orders/order-line-card';
import { OrderSteps } from '../components/orders/order-steps';
import { ShipmentsPanel } from '../components/orders/shipments-panel';
import { useOrderAction, usePlatformOrder } from '../hooks';
import { formatCurrency, formatDateTime } from '../utils/platform-format';

/** Order detail; agents do the ID card work (proofs, card checks) for their schools. */
export default function OrderDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { isEducardAdmin, isEducardAgent } = useRole();
  const canWorkCards = isEducardAdmin || isEducardAgent;
  const { data: order, isLoading } = usePlatformOrder(id);
  const action = useOrderAction(id);
  const [cancelling, setCancelling] = useState(false);

  if (isLoading) {
    return <PageSkeleton />;
  }
  if (!order) {
    return (
      <EmptyState
        icon={Package}
        title="Order not found"
        action={<Button onClick={() => navigate(ROUTES.PLATFORM.ORDERS)}>Back to orders</Button>}
      />
    );
  }

  const busy = action.isPending;
  const cancel = order.cancel;
  const canSendProofs = canWorkCards && order.unsent_proofs > 0;

  return (
    <div className="space-y-4">
      <BackLink to={ROUTES.PLATFORM.ORDERS} trail={['Orders', order.order_number]} />
      <ConsoleHeader
        title={`Order ${order.order_number}`}
        icon={Package}
        description={`${order.organization.name} · placed ${formatDateTime(order.placed_at)} by ${
          order.placed_by || '—'
        } · ${formatCurrency(order.total_amount)}`}
      >
        <PillBadge label={order.status_label} style={order.status_pill} />
      </ConsoleHeader>

      <SectionCard title="Progress" icon={ClipboardList} tone="teal">
        <OrderSteps steps={order.steps} />
        {(isEducardAdmin || canSendProofs) && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
            {isEducardAdmin &&
              order.status_actions.map((option) => (
                <Button
                  key={option.value}
                  disabled={busy}
                  onClick={() => action.mutate({ kind: 'status', target: option.value })}
                >
                  {option.label}
                </Button>
              ))}
            {canSendProofs && (
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => action.mutate({ kind: 'send_all_proofs' })}
              >
                <Send aria-hidden /> Send {order.unsent_proofs} proof
                {order.unsent_proofs === 1 ? '' : 's'} for approval
              </Button>
            )}
            {isEducardAdmin && order.can_ship && (
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => action.mutate({ kind: 'ship' })}
              >
                <Truck aria-hidden /> Create shipment
              </Button>
            )}
            {isEducardAdmin && cancel.allowed && (
              <Button
                variant="destructive"
                className="ml-auto"
                disabled={busy}
                onClick={() => setCancelling(true)}
              >
                <Ban aria-hidden /> Cancel order
              </Button>
            )}
          </div>
        )}
        {order.ship_hint && <p className="text-2xs mt-3 text-slate-500">{order.ship_hint}</p>}
      </SectionCard>

      {order.cancellation && (
        <div className="flex items-start gap-2.5 rounded-[10px] border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">
          <XCircle className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden />
          <div>
            <p className="text-xs font-semibold">Cancelled</p>
            <p className="text-2xs">
              {[
                order.cancellation.by && `By ${order.cancellation.by}`,
                order.cancellation.at && formatDateTime(order.cancellation.at),
                order.cancellation.reason,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <SectionCard
            title="Items"
            description={
              order.with_approval
                ? 'ID card lines need the school’s approval before printing'
                : undefined
            }
            icon={Package}
            contentClassName="space-y-3"
          >
            {order.lines.map((line) => (
              <OrderLineCard
                key={line.id}
                orderId={id}
                line={line}
                canAct={canWorkCards}
                proofOpen={order.proof_open}
                onSendProof={(item) => action.mutate({ kind: 'send_proof', item })}
              />
            ))}
          </SectionCard>
          <SectionCard title="Shipments" icon={Truck} tone="blue">
            <ShipmentsPanel shipments={order.shipments} canAct={isEducardAdmin} />
          </SectionCard>
        </div>
        <div className="space-y-4">
          <SectionCard
            title="School"
            icon={Building2}
            tone="amber"
            action={
              <Button
                variant="ghost"
                onClick={() =>
                  navigate(
                    generatePath(ROUTES.PLATFORM.ORGANIZATION, { id: order.organization.public_id })
                  )
                }
              >
                <ExternalLink aria-hidden /> Open
              </Button>
            }
          >
            <div className="space-y-2 text-xs text-slate-700">
              <p className="font-semibold text-slate-900">{order.organization.name}</p>
              {order.organization.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden />{' '}
                  {order.organization.phone}
                </p>
              )}
              {order.organization.email && (
                <p className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-slate-400" aria-hidden />{' '}
                  {order.organization.email}
                </p>
              )}
              {order.organization.address && (
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-slate-400" aria-hidden />
                  {order.organization.address}
                </p>
              )}
            </div>
          </SectionCard>
          {order.notes && (
            <SectionCard title="School's notes" icon={StickyNote} tone="slate">
              <p className="text-xs whitespace-pre-wrap text-slate-700">{order.notes}</p>
            </SectionCard>
          )}
        </div>
      </div>

      <ReasonDialog
        open={cancelling}
        onOpenChange={setCancelling}
        title={`Cancel ${order.order_number}?`}
        description={orderCancelMessage(cancel)}
        confirmLabel="Cancel order"
        confirmVariant="destructive"
        required={cancel.after_approval}
        placeholder={ORDER_CANCEL_PLACEHOLDER}
        isPending={busy}
        onConfirm={(reason) =>
          action.mutate(
            { kind: 'status', target: 'cancelled', reason },
            { onSuccess: () => setCancelling(false) }
          )
        }
      />
    </div>
  );
}
