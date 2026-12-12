/**
 * Previous / Next buttons for step-through navigators (one student, card or page at a
 * time). Previous is a soft violet tint; Next, the forward action, uses the brand
 * teal-to-violet gradient. Disabled buttons turn plain grey so the end of the list is clear.
 */
import * as React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

type Direction = 'previous' | 'next';
type Size = 'console' | 'sm' | 'md';

const DIRECTION_CLASSES: Record<Direction, string> = {
  previous:
    'border border-violet-200 bg-[#f6f3ff] text-violet-700 hover:border-violet-300 hover:bg-violet-100 hover:text-violet-800',
  next: 'border border-transparent bg-[linear-gradient(110deg,#0d9488,#6d28d9)] text-white shadow-[0_4px_12px_-6px_rgba(109,40,217,0.6)] hover:brightness-[0.95]',
};

const DISABLED =
  'disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:bg-none disabled:text-slate-400 disabled:shadow-none disabled:hover:brightness-100';

const SIZE_CLASSES: Record<Size, { text: string; icon: string; svg: string }> = {
  // Console pages: 32px, 11px text, 6px corners.
  console: {
    text: 'h-8 gap-1.5 rounded-[6px] px-3 text-2xs',
    icon: 'h-8 w-8 rounded-[6px]',
    svg: 'h-3.5 w-3.5',
  },
  sm: {
    text: 'h-8 gap-1.5 rounded-lg px-3 text-xs',
    icon: 'h-8 w-8 rounded-lg',
    svg: 'h-3.5 w-3.5',
  },
  md: { text: 'h-9 gap-2 rounded-lg px-4 text-sm', icon: 'h-9 w-9 rounded-lg', svg: 'h-4 w-4' },
};

export interface NavStepButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  direction: Direction;
  size?: Size;
  /** Arrow only; pass an aria-label. */
  iconOnly?: boolean;
}

export const NavStepButton = React.forwardRef<HTMLButtonElement, NavStepButtonProps>(
  (
    {
      direction,
      size = 'console',
      iconOnly = false,
      className,
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const sizes = SIZE_CLASSES[size];
    const Icon = direction === 'previous' ? ChevronLeft : ChevronRight;
    const label = children ?? (direction === 'previous' ? 'Previous' : 'Next');
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex shrink-0 items-center justify-center font-medium whitespace-nowrap transition-all focus-visible:ring-2 focus-visible:ring-violet-500/30 focus-visible:outline-none',
          iconOnly ? sizes.icon : sizes.text,
          DIRECTION_CLASSES[direction],
          DISABLED,
          className
        )}
        {...props}
      >
        {direction === 'previous' && <Icon className={sizes.svg} aria-hidden />}
        {!iconOnly && label}
        {direction === 'next' && <Icon className={sizes.svg} aria-hidden />}
      </button>
    );
  }
);
NavStepButton.displayName = 'NavStepButton';
