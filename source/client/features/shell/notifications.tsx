import type { ReactNode } from 'react';
import { lazy, Suspense, useEffect, useState } from 'react';
import type { NotificationsView } from '#source/contract/api';
import { loadNotifications, readNotifications } from '#source/client/api/people';
import { copy, notificationsLabel, unreadBadgeText } from '#source/client/copy';
import { IconButton, IconButtonShape } from '#source/client/design-system/button';
import { useDialogOpen } from '#source/client/design-system/dialog-route';
import { BellIcon } from '#source/client/design-system/icon';
import { LIVE_NOTIFICATIONS_PATH } from '#source/contract/endpoints';

const NotificationSheet = lazy(async () => {
  const [module] = await Promise.all([
    import('#source/client/features/shell/notification-sheet'),
    import('#source/client/features/shell/notification-list'),
  ]);
  return { default: module.NotificationSheet };
});
const NOTIFICATIONS_ROUTE = 'notifications';
const RECONNECT_DELAY_IN_MILLISECONDS = 30_000;
const REFRESH_INTERVAL_IN_MILLISECONDS = 60_000;

export function NotificationBell(): ReactNode {
  const [view, setView] = useState<NotificationsView | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [readRound, setReadRound] = useState(0);
  const [isSheetMounted, setIsSheetMounted] = useState(false);
  const changeOpen = (isNowOpen: boolean): void => {
    setIsOpen(isNowOpen);
    if (isNowOpen) {
      setIsSheetMounted(true);
    }
  };
  useDialogOpen({ isOpen, onOpenChange: changeOpen, route: NOTIFICATIONS_ROUTE });
  useEffect(() => {
    let isMounted = true;
    const refresh = async (): Promise<void> => {
      const next = await loadNotifications().catch(() => null);
      if (isMounted && next != null) {
        setView(next);
      }
    };
    void refresh();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refresh();
      }
    }, REFRESH_INTERVAL_IN_MILLISECONDS);
    let socket: WebSocket | null = null;
    let reconnection = 0;
    const connect = (): void => {
      socket = new WebSocket(liveAddress());
      socket.addEventListener('message', () => {
        void refresh();
      });
      socket.addEventListener('close', () => {
        if (isMounted) {
          reconnection = window.setTimeout(connect, RECONNECT_DELAY_IN_MILLISECONDS);
        }
      });
    };
    connect();
    return () => {
      isMounted = false;
      window.clearInterval(timer);
      window.clearTimeout(reconnection);
      socket?.close();
    };
  }, []);
  const unreadCount = view?.unreadCount ?? 0;
  return (
    <>
      <IconButton
        badge={unreadBadgeText(unreadCount)}
        icon={BellIcon}
        label={notificationsLabel(unreadCount)}
        onClick={() => {
          changeOpen(true);
        }}
        shape={IconButtonShape.SQUARE}
        tooltip={copy.notification.title}
      />
      {isSheetMounted ? (
        <Suspense fallback={null}>
          <NotificationSheet
            isOpen={isOpen}
            onOpenChange={changeOpen}
            onReadAll={async () => {
              setView(await readNotifications());
              setReadRound((round) => round + 1);
            }}
            onView={setView}
            readRound={readRound}
            route={NOTIFICATIONS_ROUTE}
            unreadCount={unreadCount}
            view={view}
          />
        </Suspense>
      ) : null}
    </>
  );
}

function liveAddress(): string {
  const address = new URL(LIVE_NOTIFICATIONS_PATH, window.location.href);
  address.protocol = address.protocol === 'https:' ? 'wss:' : 'ws:';
  return address.toString();
}
