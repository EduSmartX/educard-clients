/**
 * Page building blocks for every console page: header, back link, tabs, section cards,
 * label / value lists, empty states, notes, list cards, loading skeleton and the sticky
 * Cancel / Save bar of editor pages.
 */
import { useCallback, type ReactNode } from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Info, Loader2, Save, type LucideIcon } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { formatNumber } from '../../utils/platform-format';
import type { Tone } from './badges';
import { ConsoleButton } from './form-controls';
import { CONSOLE_CARD, CONSOLE_HERO_TILE, TONE_TILES } from './styles';

/* ---------------------------------- Header --------------------------------- */

interface ConsoleHeaderProps {
  title: string;
  description?: ReactNode;
  icon?: LucideIcon;
  /** Buttons shown on the right (Add, Export, ...). */
  children?: ReactNode;
  className?: string;
}

/** Page title for every console page: tinted icon tile, 23px title, one-line description, actions. */
export function ConsoleHeader({
  title,
  description,
  icon: Icon,
  children,
  className,
}: Readonly<ConsoleHeaderProps>) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        {Icon && (
          <span
            className={cn(
              'flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-[10px]',
              CONSOLE_HERO_TILE
            )}
          >
            <Icon className="h-[22px] w-[22px]" strokeWidth={2} aria-hidden />
          </span>
        )}
        <div className="min-w-0">
          <h1 className="truncate text-[1.4375rem] leading-8 font-bold tracking-[-0.02em] text-slate-900">
            {title}
          </h1>
          {description && <p className="mt-0.5 text-xs text-slate-600">{description}</p>}
        </div>
      </div>
      {children && (
        <div className="flex flex-shrink-0 flex-wrap items-center gap-2">{children}</div>
      )}
    </div>
  );
}

/* -------------------------------- Back link -------------------------------- */

/** Back to the previous page when it was opened from inside the console, else to `fallback`. */
export function useGoBack(fallback: string) {
  const navigate = useNavigate();
  const location = useLocation();
  return useCallback(
    () => (location.key === 'default' ? navigate(fallback) : navigate(-1)),
    [location.key, navigate, fallback]
  );
}

interface BackLinkProps {
  /** Where to go when there is no history, or always when `history` is off. */
  to: string;
  /** Breadcrumb parts: "Orders / ORD-001 / Class 12 - A". Empty parts are skipped. */
  trail: (string | null | undefined)[];
  /** Off: always go to `to` (editors whose list keeps its own state). */
  history?: boolean;
}

/** "← Orders / ORD-001": the breadcrumb-style back link above a page header. */
export function BackLink({ to, trail, history = true }: Readonly<BackLinkProps>) {
  const navigate = useNavigate();
  const goBack = useGoBack(to);
  return (
    <button
      type="button"
      onClick={history ? goBack : () => navigate(to)}
      className="inline-flex w-fit items-center gap-1 text-xs font-medium text-slate-600 hover:text-violet-700"
    >
      <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
      {trail.filter(Boolean).join(' / ')}
    </button>
  );
}

/* ----------------------------------- Tabs ---------------------------------- */

export interface ConsoleTab {
  value: string;
  label: string;
  icon?: LucideIcon;
  /** Shown as a small pill after the label. */
  count?: number;
}

/**
 * Console tab bar: 12px labels on an underline, the active tab marked by the brand
 * teal-to-purple bar. Render inside a Radix / ui <Tabs> root.
 */
export function ConsoleTabList({
  tabs,
  className,
}: Readonly<{ tabs: ConsoleTab[]; className?: string }>) {
  return (
    <div className={cn('overflow-x-auto', className)}>
      <TabsPrimitive.List className="flex min-w-max items-center gap-1 border-b border-slate-200">
        {tabs.map(({ value, label, icon: Icon, count }) => (
          <TabsPrimitive.Trigger
            key={value}
            value={value}
            className={cn(
              'group relative inline-flex h-10 items-center gap-1.5 px-3 text-xs font-medium whitespace-nowrap text-slate-500 transition-colors hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-teal-500/30 focus-visible:outline-none',
              'data-[state=active]:font-semibold data-[state=active]:text-violet-700',
              'after:absolute after:inset-x-2 after:-bottom-px after:h-[2px] after:rounded-full after:bg-transparent data-[state=active]:after:bg-[linear-gradient(90deg,#14b8a6,#7c3aed)]'
            )}
          >
            {Icon && (
              <Icon
                className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-600 group-data-[state=active]:text-violet-600"
                aria-hidden
              />
            )}
            {label}
            {count !== undefined && (
              <span className="text-3xs rounded-full bg-slate-100 px-1.5 py-px leading-4 font-semibold text-slate-600 group-data-[state=active]:bg-[#f3efff] group-data-[state=active]:text-violet-700">
                {formatNumber(count)}
              </span>
            )}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
    </div>
  );
}

/* ------------------------------- Section card ------------------------------ */

// A faint wash behind the card title, per tone.
const TONE_WASH: Record<Tone, string> = {
  violet: 'bg-[linear-gradient(180deg,#faf8ff_0,#ffffff_72px)]',
  teal: 'bg-[linear-gradient(180deg,#f3fcfa_0,#ffffff_72px)]',
  blue: 'bg-[linear-gradient(180deg,#f4faff_0,#ffffff_72px)]',
  amber: 'bg-[linear-gradient(180deg,#fffaf2_0,#ffffff_72px)]',
  emerald: 'bg-[linear-gradient(180deg,#f2fbf6_0,#ffffff_72px)]',
  rose: 'bg-[linear-gradient(180deg,#fff6f7_0,#ffffff_72px)]',
  slate: 'bg-white',
};

interface SectionCardProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  /** Colour of the icon tile and the wash behind the title. */
  tone?: Tone;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}

/** A titled panel used for every section of the console: 14px title, 11px description. */
export function SectionCard({
  title,
  description,
  icon: Icon,
  tone = 'violet',
  action,
  children,
  className,
  contentClassName,
}: Readonly<SectionCardProps>) {
  return (
    <section
      className={cn(CONSOLE_CARD, TONE_WASH[tone], 'min-w-0 px-[18px] pt-5 pb-4', className)}
    >
      <header className="mb-[18px] flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {Icon && (
            <span
              className={cn(
                'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-[7px]',
                TONE_TILES[tone]
              )}
            >
              <Icon className="h-4 w-4" aria-hidden />
            </span>
          )}
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
            {description && <p className="text-2xs mt-1 text-slate-500">{description}</p>}
          </div>
        </div>
        {action && <div className="flex flex-shrink-0 flex-wrap items-center gap-3">{action}</div>}
      </header>
      <div className={contentClassName}>{children}</div>
    </section>
  );
}

/* -------------------------------- List card -------------------------------- */

/** The white card around a list page's filter bar and table. */
export function ListCard({
  toolbar,
  children,
  className,
}: Readonly<{ toolbar?: ReactNode; children: ReactNode; className?: string }>) {
  return (
    <section className={cn(CONSOLE_CARD, 'min-w-0 px-[17px] pt-5 pb-4', className)}>
      {toolbar && (
        <div className="mb-[15px] flex flex-col gap-[9px] sm:flex-row sm:flex-wrap sm:items-center">
          {toolbar}
        </div>
      )}
      {children}
    </section>
  );
}

/* ------------------------------- Detail list ------------------------------- */

export interface DetailItem {
  label: string;
  value: ReactNode;
  /** Span both columns on wide screens (long text such as addresses). */
  wide?: boolean;
}

/** Label / value pairs in a responsive two-column grid; empty values show a dash. */
export function DetailList({
  items,
  className,
}: Readonly<{ items: DetailItem[]; className?: string }>) {
  return (
    <dl className={cn('grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2', className)}>
      {items.map((item) => (
        <div key={item.label} className={cn('min-w-0', item.wide && 'sm:col-span-2')}>
          <dt className="text-3xs font-semibold tracking-[0.04em] text-slate-500 uppercase">
            {item.label}
          </dt>
          <dd className="mt-1 text-xs break-words text-slate-900">
            {item.value === '' || item.value === null || item.value === undefined ? (
              <span className="text-slate-400">—</span>
            ) : (
              item.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/* ------------------------------ Empty / notes ------------------------------ */

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: Readonly<EmptyStateProps>) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[7px] border border-dashed border-slate-200 bg-white/60 px-5 py-8 text-center">
      <span className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-[9px] bg-[#f3efff] text-violet-700">
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <p className="text-[0.8125rem] font-semibold text-slate-900">{title}</p>
      {description && <p className="text-2xs mt-1 max-w-md text-slate-500">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

/** A list or record that failed to load, with a way to ask again. */
export function LoadError({
  what,
  onRetry,
  retrying = false,
}: Readonly<{ what: string; onRetry: () => void; retrying?: boolean }>) {
  return (
    <EmptyState
      icon={AlertTriangle}
      title={`Could not load ${what}`}
      description="Check your connection and try again."
      action={
        <ConsoleButton variant="outline" onClick={onRetry} disabled={retrying}>
          {retrying && <Loader2 className="animate-spin" aria-hidden />} Try again
        </ConsoleButton>
      }
    />
  );
}

/** A quiet blue note under a list ("Deleting hides ..."). */
export function InfoNote({
  children,
  className,
}: Readonly<{ children: ReactNode; className?: string }>) {
  return (
    <p
      className={cn(
        'text-2xs flex items-start gap-2 rounded-[6px] border border-blue-200 bg-blue-50 px-3 py-2 text-[#31577c]',
        className
      )}
    >
      <Info className="mt-px h-3 w-3 flex-shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

/* --------------------------- Loading and save bar -------------------------- */

/** Placeholder while a detail or editor page loads. */
export function PageSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-14 w-1/2" />
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}

interface StickyActionBarProps {
  onCancel: () => void;
  submitLabel: string;
  saving?: boolean;
  /** Leave out inside a <form>: the button then submits it. */
  onSubmit?: () => void;
}

/** Cancel / Save pinned to the bottom of editor pages. */
export function StickyActionBar({
  onCancel,
  submitLabel,
  saving = false,
  onSubmit,
}: Readonly<StickyActionBarProps>) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:pr-24 lg:pl-[206px]">
      <div className="mx-auto flex max-w-6xl justify-end gap-2">
        <ConsoleButton type="button" variant="outline" onClick={onCancel}>
          Cancel
        </ConsoleButton>
        <ConsoleButton type={onSubmit ? 'button' : 'submit'} onClick={onSubmit} disabled={saving}>
          {saving ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
          {submitLabel}
        </ConsoleButton>
      </div>
    </div>
  );
}
