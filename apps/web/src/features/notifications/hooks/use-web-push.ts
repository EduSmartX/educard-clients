import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { QueryKeys } from '@educard/shared';
import {
  disableWebPush,
  enableWebPush,
  syncWebPush,
  webPushState,
  type WebPushState,
} from '../push/web-push';

interface WorkerMessage {
  type?: string;
  title?: string;
  body?: string;
  link?: string;
}

/**
 * For signed-in pages: registers this browser once per session when push is already
 * allowed, refreshes the inbox when a push arrives, shows a toast in the focused tab, and
 * opens a clicked notification in this tab.
 */
export function useWebPushSession(userId: string | undefined) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    if (userId) {
      void syncWebPush();
    }
  }, [userId]);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) {
      return undefined;
    }
    const onMessage = (event: MessageEvent<WorkerMessage>) => {
      const message = event.data ?? {};
      if (message.type === 'educard-push-refresh') {
        void queryClient.invalidateQueries({ queryKey: QueryKeys.NOTIFICATIONS.ALL });
      } else if (message.type === 'educard-push' && message.title) {
        const link = message.link;
        toast(message.title, {
          description: message.body,
          action: link ? { label: 'View', onClick: () => navigate(link) } : undefined,
        });
      } else if (message.type === 'educard-push-open' && message.link) {
        navigate(message.link);
      }
    };
    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, [navigate, queryClient]);
}

/** The "desktop notifications" control on the settings page. */
export function useWebPushControl() {
  const [state, setState] = useState<WebPushState>(() => webPushState());
  const [busy, setBusy] = useState(false);

  const enable = useCallback(async () => {
    setBusy(true);
    try {
      setState(await enableWebPush());
    } finally {
      setBusy(false);
    }
  }, []);

  const disable = useCallback(async () => {
    setBusy(true);
    try {
      await disableWebPush({ keepOff: true });
    } finally {
      setState(webPushState());
      setBusy(false);
    }
  }, []);

  return { state, busy, enable, disable };
}
