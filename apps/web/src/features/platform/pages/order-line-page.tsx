import { generatePath, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { IdCard, XCircle } from 'lucide-react';
import { ROUTES } from '@/constants/app-config';
import { useRole } from '@/hooks/use-role';
import { cn } from '@/lib/utils';
import {
  BackLink,
  CONSOLE_CARD,
  ConsoleButton as Button,
  ConsoleHeader,
  EmptyState,
  PageSkeleton,
  PillBadge,
} from '../components/console';
import { LineApprovalStep } from '../components/orders/line-approval-step';
import { LineCheckStep } from '../components/orders/line-check-step';
import { LinePrintStep } from '../components/orders/line-print-step';
import { useOrderLine } from '../hooks';

const STEPS = new Set(['check', 'approval', 'print']);

/**
 * One class's ID cards: check the cards → send for approval → print. Agents check cards and run
 * proofs for their schools; printing stays with admins.
 */
export default function OrderLinePage() {
  const { id = '', itemId = '0' } = useParams();
  const item = Number(itemId);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isEducardAdmin, isEducardAgent } = useRole();
  const canWorkCards = isEducardAdmin || isEducardAgent;
  const { data: line, isLoading } = useOrderLine(id, item);
  const requested = searchParams.get('step') ?? 'check';
  const step = STEPS.has(requested) ? requested : 'check';
  const orderPath = generatePath(ROUTES.PLATFORM.ORDER, { id });

  if (isLoading) {
    return <PageSkeleton />;
  }
  if (!line) {
    return (
      <EmptyState
        icon={IdCard}
        title="ID card line not found"
        action={<Button onClick={() => navigate(orderPath)}>Back to order</Button>}
      />
    );
  }

  return (
    <div className="space-y-4">
      <BackLink
        to={orderPath}
        history={false}
        trail={['Orders', line.order.order_number, line.class_name || 'ID cards']}
      />
      <ConsoleHeader
        title={`${line.class_name || 'ID cards'} · ${line.order.organization_name}`}
        icon={IdCard}
        description={[
          line.design && `Design: ${line.design}`,
          line.class_teacher && `Class teacher: ${line.class_teacher}`,
          `${line.counts.students} students`,
        ]
          .filter(Boolean)
          .join(' · ')}
      />

      {line.cancelled && (
        <div className="text-2xs flex items-center gap-2.5 rounded-[10px] border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">
          <XCircle className="h-4 w-4 flex-shrink-0" aria-hidden />
          This order is cancelled: nothing for this class will be printed.
        </div>
      )}

      <nav aria-label="Steps" className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        {line.steps.map((entry, index) => {
          const active = entry.key === step;
          return (
            <button
              key={entry.key}
              type="button"
              onClick={() => setSearchParams({ step: entry.key }, { replace: true })}
              aria-current={active ? 'step' : undefined}
              className={cn(
                CONSOLE_CARD,
                'relative flex items-center gap-3 overflow-hidden px-4 py-3 text-left transition-colors',
                active
                  ? 'border-violet-300 bg-[linear-gradient(180deg,#faf8ff_0,#ffffff_100%)] ring-2 ring-violet-100'
                  : 'hover:border-violet-200'
              )}
            >
              <span
                aria-hidden
                className={cn(
                  'absolute inset-x-0 top-0 h-[3px]',
                  active ? 'bg-[linear-gradient(90deg,#14b8a6,#7c3aed)]' : 'bg-transparent'
                )}
              />
              <span
                className={cn(
                  'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-[8px] text-xs font-bold',
                  active
                    ? 'bg-[linear-gradient(135deg,#14b8a6,#7c3aed)] text-white'
                    : 'bg-slate-100 text-slate-500'
                )}
              >
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 space-y-1">
                <span className="block text-xs font-semibold text-slate-900">{entry.label}</span>
                <PillBadge label={entry.badge} style={entry.badge_style} />
              </span>
            </button>
          );
        })}
      </nav>

      {step === 'check' && <LineCheckStep orderId={id} line={line} canAct={canWorkCards} />}
      {step === 'approval' && <LineApprovalStep orderId={id} line={line} canAct={canWorkCards} />}
      {step === 'print' && <LinePrintStep orderId={id} line={line} canAct={isEducardAdmin} />}
    </div>
  );
}
