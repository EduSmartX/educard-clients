import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { Tone } from '../console/badges';
import { CONSOLE_CARD, TONE_TILES } from '../console/styles';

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
