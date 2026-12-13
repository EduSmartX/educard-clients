/**
 * Console badges: soft tinted pills (categories, counts) and status pills with a dot.
 * Tone names and which tone a status gets come from @educard/shared (mobile uses them too).
 */
import type { ReactNode } from 'react';
import { pillTone, type PlatformTone } from '@educard/shared';
import { cn } from '@/lib/utils';

export { toneForIndex } from '@educard/shared';

export type Tone = PlatformTone;

const TONE_CLASSES: Record<Tone, string> = {
  violet: 'border-[#e9ddff] bg-[#f3efff] text-violet-700',
  teal: 'border-teal-200 bg-teal-50 text-teal-700',
  blue: 'border-sky-200 bg-sky-50 text-sky-700',
  amber: 'border-amber-200 bg-amber-50 text-amber-700',
  emerald: 'border-emerald-200 bg-[#e9f8f0] text-[#16845b]',
  rose: 'border-rose-200 bg-rose-50 text-rose-700',
  slate: 'border-slate-200 bg-slate-50 text-slate-600',
};

const DOT_CLASSES: Record<Tone, string> = {
  violet: 'bg-violet-600',
  teal: 'bg-teal-500',
  blue: 'bg-sky-500',
  amber: 'bg-amber-500',
  emerald: 'bg-[#16845b]',
  rose: 'bg-rose-500',
  slate: 'bg-slate-400',
};

interface ToneBadgeProps {
  tone?: Tone;
  icon?: ReactNode;
  children: ReactNode;
  /** Off for the plain "4 Archived" pill on summary cards. */
  bordered?: boolean;
  className?: string;
}

/** A small 10px pill: categories, counts, "Pending", "4 Archived". */
export function ToneBadge({
  tone = 'slate',
  icon,
  children,
  bordered = true,
  className,
}: Readonly<ToneBadgeProps>) {
  return (
    <span
      className={cn(
        'text-3xs inline-flex items-center gap-1 rounded-full px-2 py-[3px] leading-3.5 font-medium whitespace-nowrap',
        TONE_CLASSES[tone],
        bordered ? 'border' : 'border-transparent',
        className
      )}
    >
      {icon}
      {children}
    </span>
  );
}

/** A label coloured by the backend's pill style (ok / warn / bad / off; anything else is blue). */
export function PillBadge({ label, style }: Readonly<{ label: string; style?: string }>) {
  return <ToneBadge tone={pillTone(style)}>{label}</ToneBadge>;
}

/** "● Active": a borderless status pill with a coloured dot. */
export function StatusPill({ tone, children }: Readonly<{ tone: Tone; children: ReactNode }>) {
  return (
    <ToneBadge
      tone={tone}
      bordered={false}
      className="py-1"
      icon={<span className={cn('h-[5px] w-[5px] rounded-full', DOT_CLASSES[tone])} />}
    >
      {children}
    </ToneBadge>
  );
}
