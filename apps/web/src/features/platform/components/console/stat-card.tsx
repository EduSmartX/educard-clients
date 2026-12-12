import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { ToneBadge, type Tone } from './badges';
import { CONSOLE_CARD } from './styles';

// Per tone: icon tile, the wash in the card's corner, the stripe along the top, and the
// border/ring when the card is the active filter.
const TONE_STYLES: Record<Tone, { tile: string; wash: string; stripe: string; active: string }> = {
  violet: {
    tile: 'bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white',
    wash: 'to-violet-100/70',
    stripe: 'from-violet-500 to-fuchsia-400',
    active: 'border-violet-300 ring-violet-200',
  },
  teal: {
    tile: 'bg-gradient-to-br from-teal-500 to-emerald-500 text-white',
    wash: 'to-teal-100/70',
    stripe: 'from-teal-500 to-emerald-400',
    active: 'border-teal-300 ring-teal-200',
  },
  blue: {
    tile: 'bg-gradient-to-br from-sky-500 to-blue-500 text-white',
    wash: 'to-sky-100/70',
    stripe: 'from-sky-500 to-blue-400',
    active: 'border-sky-300 ring-sky-200',
  },
  amber: {
    tile: 'bg-gradient-to-br from-amber-400 to-orange-500 text-white',
    wash: 'to-amber-100/70',
    stripe: 'from-amber-400 to-orange-400',
    active: 'border-amber-300 ring-amber-200',
  },
  emerald: {
    tile: 'bg-gradient-to-br from-emerald-500 to-green-500 text-white',
    wash: 'to-emerald-100/70',
    stripe: 'from-emerald-500 to-green-400',
    active: 'border-emerald-300 ring-emerald-200',
  },
  rose: {
    tile: 'bg-gradient-to-br from-rose-500 to-pink-500 text-white',
    wash: 'to-rose-100/70',
    stripe: 'from-rose-500 to-pink-400',
    active: 'border-rose-300 ring-rose-200',
  },
  slate: {
    tile: 'bg-gradient-to-br from-slate-400 to-slate-500 text-white',
    wash: 'to-slate-100/80',
    stripe: 'from-slate-400 to-slate-300',
    active: 'border-slate-300 ring-slate-200',
  },
};

interface StatCardProps {
  icon: LucideIcon;
  title: string;
  value: ReactNode;
  /** Context after the number: "Total · 18 Active", "Configured". */
  meta?: ReactNode;
  /** Pill after the meta ("4 Archived"). */
  badge?: { label: string; tone: Tone; icon?: ReactNode };
  tone?: Tone;
  active?: boolean;
  isLoading?: boolean;
  onClick?: () => void;
}

/** A headline number card; clickable cards apply a filter or open a section. */
export function StatCard({
  icon: Icon,
  title,
  value,
  meta,
  badge,
  tone = 'teal',
  active = false,
  isLoading = false,
  onClick,
}: Readonly<StatCardProps>) {
  const styles = TONE_STYLES[tone];
  const body = (
    <>
      <span
        aria-hidden
        className={cn('absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r', styles.stripe)}
      />
      <span className="flex min-w-0 items-center gap-2.5 text-[0.8125rem] font-semibold text-slate-900">
        <span
          className={cn('grid h-7 w-7 flex-shrink-0 place-items-center rounded-[7px]', styles.tile)}
        >
          <Icon className="h-4 w-4" strokeWidth={2} aria-hidden />
        </span>
        <span className="truncate">{title}</span>
      </span>
      {isLoading ? (
        <Skeleton className="mt-3 h-6 w-20" />
      ) : (
        <span className="mt-3 flex flex-wrap items-center gap-2">
          <strong className="text-[1.1875rem] leading-6 font-bold text-slate-900">{value}</strong>
          {meta && <span className="text-2xs text-slate-500">{meta}</span>}
          {badge && (
            <ToneBadge tone={badge.tone} icon={badge.icon} bordered={false}>
              {badge.label}
            </ToneBadge>
          )}
        </span>
      )}
    </>
  );
  const className = cn(
    CONSOLE_CARD,
    'relative flex min-h-[94px] w-full flex-col overflow-hidden bg-gradient-to-br from-white from-45% px-[18px] py-4 text-left transition-[colors,box-shadow]',
    styles.wash,
    active && cn('ring-2', styles.active)
  );
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        className,
        !active && 'hover:border-slate-300 hover:shadow-[0_4px_14px_-6px_rgba(15,23,42,0.18)]'
      )}
    >
      {body}
    </button>
  ) : (
    <div className={className}>{body}</div>
  );
}
