import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Building2,
  Clock,
  GraduationCap,
  MapPin,
  MessageSquareWarning,
  Package,
  TrendingUp,
  UserX,
  Users,
} from 'lucide-react';
import { ORDER_STATUS_LABELS } from '@educard/shared';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/constants/app-config';
import { useAuth } from '@/hooks/use-auth';
import { useRole } from '@/hooks/use-role';
import { cn } from '@/lib/utils';
import { EmptyState, SectionCard } from '../components/common';
import {
  CONSOLE_SECONDARY_BUTTON,
  ConsoleHeader,
  StatCard,
  TONE_TILES,
} from '../components/console';
import { RankedBars } from '../components/dashboard/ranked-bars';
import { RegistrationsChart } from '../components/dashboard/registrations-chart';
import { usePlatformDashboard } from '../hooks';
import { formatNumber } from '../utils/platform-format';

// Attention rows: left edge, row tint, and count pill per tone.
const ATTENTION_TONES: Record<
  'amber' | 'rose' | 'blue' | 'violet',
  { edge: string; row: string; pill: string }
> = {
  amber: {
    edge: 'border-l-amber-400',
    row: 'bg-gradient-to-r from-amber-50/80 to-white hover:from-amber-50',
    pill: 'bg-amber-100 text-amber-800',
  },
  rose: {
    edge: 'border-l-rose-400',
    row: 'bg-gradient-to-r from-rose-50/80 to-white hover:from-rose-50',
    pill: 'bg-rose-100 text-rose-700',
  },
  blue: {
    edge: 'border-l-sky-400',
    row: 'bg-gradient-to-r from-sky-50/80 to-white hover:from-sky-50',
    pill: 'bg-sky-100 text-sky-800',
  },
  violet: {
    edge: 'border-l-violet-400',
    row: 'bg-gradient-to-r from-[#f3efff]/80 to-white hover:from-[#f3efff]',
    pill: 'bg-[#ebe4ff] text-violet-800',
  },
};

function AttentionRow({
  icon: Icon,
  label,
  count,
  tone,
  onClick,
}: Readonly<{
  icon: typeof Clock;
  label: string;
  count: number;
  tone: keyof typeof ATTENTION_TONES;
  onClick: () => void;
}>) {
  const styles = ATTENTION_TONES[tone];
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex h-11 w-full items-center gap-2.5 rounded-[7px] border border-l-[3px] border-slate-200 px-2.5 text-left text-xs transition-colors',
        count ? cn(styles.edge, styles.row) : 'border-l-slate-200 bg-white hover:bg-slate-50'
      )}
    >
      <span
        className={cn(
          'grid h-7 w-7 flex-shrink-0 place-items-center rounded-[6px]',
          count ? TONE_TILES[tone] : TONE_TILES.slate
        )}
      >
        <Icon className="h-3.5 w-3.5" aria-hidden />
      </span>
      <span className="flex-1 font-medium text-slate-900">{label}</span>
      <span
        className={cn(
          'text-3xs inline-flex items-center gap-1 rounded-full px-2 py-[3px] font-semibold',
          count ? styles.pill : 'bg-slate-100 text-slate-600'
        )}
      >
        {formatNumber(count)}
        <ArrowRight className="h-2.5 w-2.5" aria-hidden />
      </span>
    </button>
  );
}

// Order status colours: bar and dot per status, slate for anything new.
const ORDER_STATUS_COLOURS: Record<string, string> = {
  ordered: 'bg-sky-500',
  in_review: 'bg-indigo-500',
  awaiting_approval: 'bg-amber-500',
  approved: 'bg-violet-500',
  processing: 'bg-orange-500',
  shipped: 'bg-teal-500',
  delivered: 'bg-emerald-500',
  cancelled: 'bg-rose-500',
};

const TODAY_FORMAT = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export default function PlatformDashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isEducardAdmin } = useRole();
  const { data, isLoading } = usePlatformDashboard();

  const goOrganizations = (query: string) =>
    navigate(`${ROUTES.PLATFORM.ORGANIZATIONS}${query ? `?${query}` : ''}`);

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-11 w-80 rounded-[9px]" />
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {['a', 'b', 'c', 'd'].map((key) => (
            <Skeleton key={key} className="h-[85px] rounded-[9px]" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-[9px]" />
      </div>
    );
  }

  const { organizations, students, orders, feedback } = data;
  const fillPercent = students.expected
    ? Math.round((students.added / students.expected) * 100)
    : null;
  const orderStatuses = Object.entries(orders.by_status).sort(([, a], [, b]) => b - a);

  return (
    <div className="flex flex-col">
      <div className="mb-[22px]">
        <ConsoleHeader
          title={`Welcome, ${user?.full_name?.split(' ')[0] || 'there'}`}
          icon={TrendingUp}
          description={
            isEducardAdmin
              ? 'Everything happening across EduCard schools today.'
              : 'The schools you look after, at a glance.'
          }
        >
          <span className="text-2xs rounded-[6px] border border-teal-200 bg-teal-50 px-2.5 py-1.5 font-medium text-teal-800">
            {TODAY_FORMAT.format(new Date())}
          </span>
        </ConsoleHeader>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Building2}
          tone="violet"
          title="Schools"
          value={formatNumber(organizations.total)}
          meta={`${formatNumber(organizations.approved)} approved`}
          badge={
            organizations.new_this_month
              ? {
                  label: `+${formatNumber(organizations.new_this_month)} this month`,
                  tone: 'violet',
                }
              : undefined
          }
          onClick={() => goOrganizations('')}
        />
        <StatCard
          icon={GraduationCap}
          tone="teal"
          title="Students added"
          value={formatNumber(students.added)}
          meta={fillPercent === null ? 'No estimates yet' : `${fillPercent}% of declared`}
        />
        <StatCard
          icon={Users}
          tone="blue"
          title="Teachers"
          value={formatNumber(data.teachers)}
          meta={`across ${formatNumber(organizations.approved)} ${organizations.approved === 1 ? 'school' : 'schools'}`}
        />
        <StatCard
          icon={Package}
          tone="amber"
          title="Open orders"
          value={formatNumber(orders.open)}
          meta={`${formatNumber(orders.total)} in total`}
          badge={orders.open ? { label: 'In progress', tone: 'amber' } : undefined}
          onClick={() => navigate(ROUTES.PLATFORM.ORDERS)}
        />
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <SectionCard
          title="Needs attention"
          description="Work waiting on EduCard"
          icon={AlertTriangle}
          tone="amber"
          className="lg:col-span-5"
          contentClassName="space-y-2"
        >
          <AttentionRow
            icon={Clock}
            tone="amber"
            label="Schools awaiting approval"
            count={organizations.pending}
            onClick={() => goOrganizations('status=pending')}
          />
          <AttentionRow
            icon={MessageSquareWarning}
            tone="rose"
            label="Open complaints"
            count={feedback.complaints_open}
            onClick={() => navigate(`${ROUTES.PLATFORM.FEEDBACK}?feedback_type=complaint`)}
          />
          <AttentionRow
            icon={Package}
            tone="blue"
            label="Orders in progress"
            count={orders.open}
            onClick={() => navigate(ROUTES.PLATFORM.ORDERS)}
          />
          {isEducardAdmin && (
            <AttentionRow
              icon={UserX}
              tone="violet"
              label="Schools without an agent"
              count={organizations.without_agent}
              onClick={() => goOrganizations('unassigned=true')}
            />
          )}
        </SectionCard>

        <SectionCard
          icon={BarChart3}
          tone="violet"
          title="New schools per month"
          description={`Last 6 months · ${formatNumber(organizations.new_this_month)} registered this month`}
          className="lg:col-span-7"
        >
          <RegistrationsChart data={data.registrations_trend} />
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <SectionCard title="Approval pipeline" icon={Building2} tone="teal">
          <div className="grid grid-cols-3 gap-2.5 text-center">
            {[
              {
                label: 'Pending',
                value: organizations.pending,
                query: 'status=pending',
                tone: 'text-amber-600',
                box: 'border-amber-200 bg-gradient-to-b from-amber-50 to-white hover:border-amber-300',
              },
              {
                label: 'Approved',
                value: organizations.approved,
                query: 'status=approved',
                tone: 'text-emerald-600',
                box: 'border-emerald-200 bg-gradient-to-b from-emerald-50 to-white hover:border-emerald-300',
              },
              {
                label: 'Rejected',
                value: organizations.rejected,
                query: 'status=rejected',
                tone: 'text-rose-600',
                box: 'border-rose-200 bg-gradient-to-b from-rose-50 to-white hover:border-rose-300',
              },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => goOrganizations(item.query)}
                className={cn('rounded-[7px] border px-2 py-2.5 transition-colors', item.box)}
              >
                <span className={cn('block text-[1.1875rem] font-bold', item.tone)}>
                  {formatNumber(item.value)}
                </span>
                <span className="text-2xs block font-medium text-slate-500">{item.label}</span>
              </button>
            ))}
          </div>
          <div className="mt-4">
            <div className="mb-1 flex justify-between text-xs">
              <span className="text-slate-600">Students added vs declared</span>
              <span className="font-semibold text-slate-900">
                {fillPercent === null ? '—' : `${fillPercent}%`}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[linear-gradient(90deg,#14b8a6,#7c3aed)]"
                style={{ width: `${Math.min(100, fillPercent ?? 0)}%` }}
              />
            </div>
            <p className="text-2xs mt-1 text-slate-500">
              {formatNumber(students.added)} of ~{formatNumber(students.expected)} declared at
              registration
            </p>
          </div>
        </SectionCard>

        <SectionCard title="Schools by state" icon={MapPin} tone="blue">
          {data.top_locations.length ? (
            <RankedBars
              unit="schools"
              rows={data.top_locations.map((row) => ({
                key: row.address__state,
                label: row.address__state,
                value: row.total,
                onClick: () => goOrganizations(`state=${encodeURIComponent(row.address__state)}`),
              }))}
            />
          ) : (
            <EmptyState icon={MapPin} title="No locations yet" />
          )}
        </SectionCard>

        <SectionCard
          title="Orders by status"
          icon={Package}
          tone="amber"
          action={
            <Button
              className={CONSOLE_SECONDARY_BUTTON}
              onClick={() => navigate(ROUTES.PLATFORM.ORDERS)}
            >
              View all
            </Button>
          }
        >
          {orderStatuses.length ? (
            <ul className="space-y-2.5">
              {orderStatuses.map(([status, count]) => {
                const colour = ORDER_STATUS_COLOURS[status] ?? 'bg-slate-400';
                return (
                  <li key={status} className="text-xs">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="flex items-center gap-2 text-slate-700">
                        <span className={cn('h-2 w-2 rounded-full', colour)} aria-hidden />
                        {ORDER_STATUS_LABELS[status] ?? status}
                      </span>
                      <span className="font-semibold text-slate-900">{formatNumber(count)}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={cn('h-full rounded-full opacity-80', colour)}
                        style={{
                          width: `${Math.round((count / Math.max(1, orders.total)) * 100)}%`,
                        }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState icon={Package} title="No orders yet" />
          )}
        </SectionCard>
      </div>
    </div>
  );
}
