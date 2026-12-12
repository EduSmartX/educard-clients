import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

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
