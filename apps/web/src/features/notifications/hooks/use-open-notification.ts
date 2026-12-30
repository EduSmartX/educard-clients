import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { NotificationItem } from '@educard/shared';
import { ROUTES } from '@/constants/app-config';
import { useAuth } from '@/hooks/use-auth';
import { resolveNotificationPath } from '../notification-targets';
import { useNotificationActions } from './use-notifications';

/**
 * Opening an entry marks it read and goes to its page; with no page for this role it
 * returns false and the caller shows it in the inbox instead.
 */
export function useOpenNotification() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const markRead = useNotificationActions().markRead.mutate;
  const role = user?.role;

  return useCallback(
    (item: NotificationItem, { fallbackToInbox = true } = {}): boolean => {
      if (!item.read) {
        markRead(item);
      }
      const path = resolveNotificationPath(item, role);
      if (path) {
        navigate(path);
        return true;
      }
      if (fallbackToInbox) {
        navigate(`${ROUTES.NOTIFICATIONS}?open=${encodeURIComponent(item.id)}`);
      }
      return false;
    },
    [markRead, navigate, role]
  );
}
