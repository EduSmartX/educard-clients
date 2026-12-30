import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, CheckCheck, Settings, Trash2 } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  NOTIFICATION_TEXT,
  flattenNotificationPages,
  groupNotifications,
  type NotificationItem,
  type NotificationStatusFilter,
} from '@educard/shared';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ROUTES } from '@/constants/app-config';
import { NotificationRow } from '../components/notification-row';
import {
  useNotificationActions,
  useNotificationList,
  usePushPreferences,
  useUnreadCount,
} from '../hooks/use-notifications';
import { useOpenNotification } from '../hooks/use-open-notification';

const ALL_CATEGORIES = 'all';

/**
 * The inbox: All / Unread tabs, a category filter, entries grouped by day, read / unread /
 * delete (with Undo), mark all read and clear read. `?open=<id>` (a push or the bell)
 * opens that entry's page, or highlights it here when this role has no page for it.
 */
export default function NotificationsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const status: NotificationStatusFilter = searchParams.get('tab') === 'unread' ? 'unread' : 'all';
  const category = searchParams.get('category') ?? '';
  const openId = searchParams.get('open');
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const highlightRef = useRef<HTMLLIElement>(null);

  const filters = useMemo(() => ({ status, category: category || undefined }), [status, category]);
  const list = useNotificationList(filters);
  const { data: unread = 0 } = useUnreadCount();
  const { data: preferences } = usePushPreferences();
  const { markRead, markUnread, markAllRead, remove, clearRead } = useNotificationActions();
  const openNotification = useOpenNotification();

  const items = flattenNotificationPages(list.data);
  const groups = groupNotifications(items);
  const categories = preferences?.categories ?? [];

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    next.delete('open');
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    if (!openId || list.isLoading) {
      return;
    }
    const item = items.find((each) => each.id === openId);
    if (!item && list.hasNextPage && !list.isFetchingNextPage) {
      void list.fetchNextPage();
      return;
    }
    if (list.isFetchingNextPage) {
      return;
    }
    const next = new URLSearchParams(searchParams);
    next.delete('open');
    setSearchParams(next, { replace: true });
    if (item && !openNotification(item, { fallbackToInbox: false })) {
      setHighlightId(item.id);
    }
  }, [openId, items, list, openNotification, searchParams, setSearchParams]);

  useEffect(() => {
    highlightRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [highlightId]);

  const handleOpen = (item: NotificationItem) => {
    if (!openNotification(item, { fallbackToInbox: false })) {
      setHighlightId(item.id);
    }
  };

  const toggleRead = (item: NotificationItem) =>
    item.read ? markUnread.mutate(item) : markRead.mutate(item);

  const hasRead = items.some((item) => item.read);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={NOTIFICATION_TEXT.TITLE}
        description={NOTIFICATION_TEXT.RETENTION}
        icon={Bell}
        actions={[
          ...(unread > 0
            ? [
                {
                  label: NOTIFICATION_TEXT.MARK_ALL_READ,
                  onClick: () => markAllRead.mutate(category || undefined),
                  icon: CheckCheck,
                  variant: 'outline' as const,
                },
              ]
            : []),
          {
            label: NOTIFICATION_TEXT.SETTINGS,
            onClick: () => navigate(ROUTES.NOTIFICATION_SETTINGS),
            icon: Settings,
            variant: 'outline' as const,
          },
        ]}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={status} onValueChange={(tab) => setParam('tab', tab === 'all' ? '' : tab)}>
          <TabsList>
            <TabsTrigger value="all">{NOTIFICATION_TEXT.ALL}</TabsTrigger>
            <TabsTrigger value="unread">
              {NOTIFICATION_TEXT.UNREAD}
              {unread > 0 ? ` (${unread})` : ''}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        {categories.length > 0 && (
          <Select
            value={category || ALL_CATEGORIES}
            onValueChange={(value) => setParam('category', value === ALL_CATEGORIES ? '' : value)}
          >
            <SelectTrigger className="w-full sm:w-56" aria-label="Category">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_CATEGORIES}>All categories</SelectItem>
              {categories.map((each) => (
                <SelectItem key={each.key} value={each.key}>
                  {each.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="rounded-2xl border border-slate-100 bg-white p-2 shadow-sm">
        {list.isLoading && (
          <div className="space-y-2 p-2">
            {[0, 1, 2, 3, 4].map((key) => (
              <Skeleton key={key} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        )}

        {!list.isLoading && list.isError && (
          <div className="px-4 py-12 text-center">
            <p className="text-sm text-slate-600">{NOTIFICATION_TEXT.UPDATE_ERROR}</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={() => list.refetch()}>
              Try again
            </Button>
          </div>
        )}

        {!list.isLoading && !list.isError && items.length === 0 && (
          <div className="px-4 py-14 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-violet-50 text-violet-600">
              <Bell className="h-6 w-6" aria-hidden />
            </span>
            <p className="mt-4 text-sm text-slate-600">
              {status === 'unread' ? NOTIFICATION_TEXT.EMPTY_UNREAD : NOTIFICATION_TEXT.EMPTY_ALL}
            </p>
          </div>
        )}

        {groups.map((group) => (
          <section key={group.key} aria-label={group.label} className="py-1">
            <h2 className="px-4 pt-3 pb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              {group.label}
            </h2>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <NotificationRow
                  key={item.id}
                  ref={item.id === highlightId ? highlightRef : undefined}
                  item={item}
                  highlighted={item.id === highlightId}
                  onOpen={handleOpen}
                  onToggleRead={toggleRead}
                  onDelete={(each) => remove.mutate(each)}
                />
              ))}
            </ul>
          </section>
        ))}

        {list.hasNextPage && (
          <div className="p-3 text-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => list.fetchNextPage()}
              isLoading={list.isFetchingNextPage}
            >
              Load more
            </Button>
          </div>
        )}
      </div>

      {hasRead && (
        <div className="text-center">
          <Button
            variant="ghost"
            size="sm"
            className="text-slate-500 hover:text-rose-600"
            onClick={() => clearRead.mutate()}
            isLoading={clearRead.isPending}
          >
            <Trash2 className="mr-2 h-4 w-4" aria-hidden />
            {NOTIFICATION_TEXT.CLEAR_READ}
          </Button>
        </div>
      )}
    </div>
  );
}
