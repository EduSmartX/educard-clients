import { forwardRef } from 'react';
import { Circle, CircleCheck, MoreHorizontal, Trash2 } from 'lucide-react';
import {
  NOTIFICATION_TEXT,
  notificationTime,
  notificationTimeLabel,
  type NotificationItem,
} from '@educard/shared';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { NotificationIcon } from './notification-icon';

interface NotificationRowProps {
  item: NotificationItem;
  onOpen: (item: NotificationItem) => void;
  onToggleRead?: (item: NotificationItem) => void;
  onDelete?: (item: NotificationItem) => void;
  compact?: boolean;
  highlighted?: boolean;
}

/**
 * One inbox entry: category tile, title, body, time and an unread dot. The full row opens
 * it; the menu (page only) marks it read or unread, or deletes it.
 */
export const NotificationRow = forwardRef<HTMLLIElement, Readonly<NotificationRowProps>>(
  ({ item, onOpen, onToggleRead, onDelete, compact = false, highlighted = false }, ref) => {
    const hasMenu = !!onToggleRead || !!onDelete;
    return (
      <li
        ref={ref}
        className={cn(
          'group relative flex items-start gap-3 rounded-xl transition-colors',
          compact ? 'px-3 py-2.5' : 'px-4 py-3.5',
          item.read ? 'hover:bg-slate-50' : 'bg-violet-50/60 hover:bg-violet-50',
          highlighted && 'ring-2 ring-violet-300'
        )}
      >
        <button
          type="button"
          onClick={() => onOpen(item)}
          className="flex min-w-0 flex-1 items-start gap-3 text-left focus-visible:outline-none"
          aria-label={`${item.read ? '' : 'Unread. '}${item.title}. ${notificationTimeLabel(item.created_at)}`}
        >
          <NotificationIcon category={item.category} size={compact ? 'sm' : 'md'} />
          <span className="min-w-0 flex-1">
            <span className="flex items-start gap-2">
              <span
                className={cn(
                  'min-w-0 flex-1 text-sm text-slate-900',
                  item.read ? 'font-medium' : 'font-semibold',
                  compact && 'truncate'
                )}
              >
                {item.title}
              </span>
              <span className="flex-shrink-0 text-xs text-slate-400">
                {notificationTime(item.created_at)}
              </span>
            </span>
            {!!item.body && (
              <span
                className={cn(
                  'mt-0.5 block text-sm text-slate-600',
                  compact ? 'line-clamp-1' : 'line-clamp-2'
                )}
              >
                {item.body}
              </span>
            )}
          </span>
          {!item.read && (
            <span aria-hidden className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-violet-600" />
          )}
        </button>

        {hasMenu && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="More actions"
                className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 rounded-xl">
              {onToggleRead && (
                <DropdownMenuItem onClick={() => onToggleRead(item)} className="cursor-pointer">
                  {item.read ? (
                    <Circle className="mr-2 h-4 w-4" />
                  ) : (
                    <CircleCheck className="mr-2 h-4 w-4" />
                  )}
                  {item.read ? NOTIFICATION_TEXT.MARK_UNREAD : NOTIFICATION_TEXT.MARK_READ}
                </DropdownMenuItem>
              )}
              {onDelete && (
                <DropdownMenuItem
                  onClick={() => onDelete(item)}
                  className="cursor-pointer text-rose-600 focus:text-rose-600"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  {NOTIFICATION_TEXT.DELETE}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </li>
    );
  }
);
NotificationRow.displayName = 'NotificationRow';
