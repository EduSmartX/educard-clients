import * as TabsPrimitive from '@radix-ui/react-tabs';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatNumber } from '../../utils/platform-format';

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
