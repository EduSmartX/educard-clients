import type { MouseEvent } from 'react';
import { MoreHorizontal, Pencil, type LucideIcon } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export interface RowAction {
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  destructive?: boolean;
  hidden?: boolean;
}

const stop = (event: MouseEvent) => event.stopPropagation();

const ICON_BUTTON =
  'grid h-6 w-6 place-items-center rounded-[5px] text-slate-500 transition-colors hover:bg-[#f3efff] hover:text-violet-700 focus-visible:ring-2 focus-visible:ring-teal-500/30 focus-visible:outline-none';

interface RowActionsProps {
  actions: RowAction[];
  label?: string;
  /** Inline pencil before the menu ("✎ ⋯"). */
  onEdit?: () => void;
}

/** "✎ ⋯" at the end of a row: optional edit pencil and a menu; clicks do not open the row. */
export function RowActions({ actions, label = 'Row actions', onEdit }: Readonly<RowActionsProps>) {
  const visible = actions.filter((action) => !action.hidden);
  if (visible.length === 0 && !onEdit) {
    return null;
  }
  return (
    <div
      className="flex items-center gap-1"
      onClick={stop}
      onKeyDown={(event) => event.stopPropagation()}
      role="presentation"
    >
      {onEdit && (
        <button
          type="button"
          aria-label={`Edit: ${label}`}
          onClick={onEdit}
          className={ICON_BUTTON}
        >
          <Pencil className="h-3 w-3" aria-hidden />
        </button>
      )}
      {visible.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" aria-label={label} className={ICON_BUTTON}>
              <MoreHorizontal className="h-3.5 w-3.5" aria-hidden />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40 rounded-[7px] p-1">
            {visible.map(({ label: itemLabel, icon: Icon, onSelect, destructive }) => (
              <DropdownMenuItem
                key={itemLabel}
                onSelect={onSelect}
                className={cn(
                  'cursor-pointer gap-2 rounded-[5px] px-2 py-1.5 text-xs',
                  destructive && 'text-rose-600 focus:bg-rose-50 focus:text-rose-600'
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden />
                {itemLabel}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
