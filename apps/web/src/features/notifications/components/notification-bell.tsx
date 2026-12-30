import { useEffect, useState } from 'react';
import { Bell, Settings } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  NOTIFICATION_TEXT,
  flattenNotificationPages,
  notificationBadgeText,
  type NotificationItem,
} from '@educard/shared';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/constants/app-config';
import { cn } from '@/lib/utils';
import {
  useNotificationActions,
  useNotificationList,
  useUnreadCount,
} from '../hooks/use-notifications';
import { useOpenNotification } from '../hooks/use-open-notification';
import { NotificationRow } from './notification-row';

const DROPDOWN_ITEMS = 8;
const TITLE_COUNT = /^\(\d+\+?\)\s/;

interface NotificationBellProps {
  /** The trigger button's look (size, colours) for the header it sits in. */
  triggerClassName: string;
  badgeClassName: string;
  iconClassName?: string;
}

/** Shows "(n)" before the tab title while there are unread notifications. */
function useTitleCount(count: number) {
  useEffect(() => {
    const base = document.title.replace(TITLE_COUNT, '');
    const badge = notificationBadgeText(count);
    document.title = badge ? `(${badge}) ${base}` : base;
  }, [count]);
}

/**
 * The header bell: unread count badge, and a dropdown with the latest entries, "Mark all
 * read", "View all" and settings. The list loads only when the dropdown opens.
 */
export function NotificationBell({
  triggerClassName,
  badgeClassName,
  iconClassName = 'h-5 w-5',
}: Readonly<NotificationBellProps>) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { data: count = 0 } = useUnreadCount();
  const list = useNotificationList({}, open);
  const { markAllRead } = useNotificationActions();
  const openNotification = useOpenNotification();
  const items = flattenNotificationPages(list.data).slice(0, DROPDOWN_ITEMS);
  const badge = notificationBadgeText(count);

  useTitleCount(count);

  const go = (path: string) => {
    setOpen(false);
    navigate(path);
  };

  const handleOpen = (item: NotificationItem) => {
    setOpen(false);
    openNotification(item);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={
            count ? `${NOTIFICATION_TEXT.TITLE}, ${count} unread` : NOTIFICATION_TEXT.TITLE
          }
          className={cn('relative', triggerClassName)}
        >
          <Bell className={iconClassName} strokeWidth={2} aria-hidden />
          {!!badge && <span className={badgeClassName}>{badge}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[min(24rem,calc(100vw-1.5rem))] rounded-2xl border-slate-100 p-0"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <p className="text-sm font-semibold text-slate-900">{NOTIFICATION_TEXT.TITLE}</p>
          <div className="flex items-center gap-1">
            {count > 0 && (
              <button
                type="button"
                onClick={() => markAllRead.mutate(undefined)}
                className="rounded-lg px-2 py-1 text-xs font-medium text-violet-700 hover:bg-violet-50"
              >
                {NOTIFICATION_TEXT.MARK_ALL_READ}
              </button>
            )}
            <button
              type="button"
              aria-label={NOTIFICATION_TEXT.SETTINGS_TITLE}
              onClick={() => go(ROUTES.NOTIFICATION_SETTINGS)}
              className="grid h-7 w-7 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="max-h-[26rem] overflow-y-auto p-1.5">
          {list.isLoading && (
            <div className="space-y-2 p-2">
              {[0, 1, 2].map((key) => (
                <Skeleton key={key} className="h-12 w-full rounded-xl" />
              ))}
            </div>
          )}
          {!list.isLoading && list.isError && (
            <p className="px-3 py-8 text-center text-sm text-slate-500">
              {NOTIFICATION_TEXT.UPDATE_ERROR}
            </p>
          )}
          {!list.isLoading && !list.isError && items.length === 0 && (
            <p className="px-3 py-8 text-center text-sm text-slate-500">
              {NOTIFICATION_TEXT.EMPTY_ALL}
            </p>
          )}
          {items.length > 0 && (
            <ul className="space-y-0.5">
              {items.map((item) => (
                <NotificationRow key={item.id} item={item} onOpen={handleOpen} compact />
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-slate-100 p-1.5">
          <button
            type="button"
            onClick={() => go(ROUTES.NOTIFICATIONS)}
            className="w-full rounded-xl px-3 py-2 text-sm font-medium text-violet-700 hover:bg-violet-50"
          >
            {NOTIFICATION_TEXT.VIEW_ALL}
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
