import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { CONSOLE_HERO_TILE } from './styles';

interface ConsoleHeaderProps {
  title: string;
  description?: ReactNode;
  icon?: LucideIcon;
  /** Buttons shown on the right (Add, Export, ...). */
  children?: ReactNode;
}

/** Page title for every console page: tinted icon tile, 23px title, one-line description, actions. */
export function ConsoleHeader({
  title,
  description,
  icon: Icon,
  children,
}: Readonly<ConsoleHeaderProps>) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
