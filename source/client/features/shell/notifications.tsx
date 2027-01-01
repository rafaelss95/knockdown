import type { ReactNode } from 'react';
import { lazy, Suspense, useEffect, useState } from 'react';
import type { NotificationsView } from '#source/contract/api';
import { loadNotifications, readNotifications } from '#source/client/api/people';
import { copy, notificationsLabel, unreadBadgeText } from '#source/client/copy';
import { IconButton, IconButtonShape } from '#source/client/design-system/button';
import { BellIcon } from '#source/client/design-system/icon';
import { useWindowOpen } from '#source/client/design-system/window-route';
import { spacedCalls } from '#source/client/features/shell/spaced-calls';
import { WindowName } from '#source/contract/app-addresses';
import { LIVE_NOTIFICATIONS_PATH } from '#source/contract/endpoints';

const NotificationSheet = lazy(async () => {
  const [module] = await Promise.all([
    import('#source/client/features/shell/notification-sheet'),
    import('#source/client/features/shell/notification-list'),
  ]);
  return { default: module.NotificationSheet };
});
const RECONNECT_DELAY_IN_MILLISECONDS = 30_000;
const REFRESH_INTERVAL_IN_MILLISECONDS = 60_000;
const REFRESH_SPACING_IN_MILLISECONDS = 3000;

export function NotificationBell(): ReactNode {
  const [view, setView] = useLiveNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const [readRound, setReadRound] = useState(0);
  const [isSheetMounted, setIsSheetMounted] = useState(false);
  const changeOpen = (isNowOpen: boolean): void => {
    setIsOpen(isNowOpen);
    if (isNowOpen) {
      setIsSheetMounted(true);
    }
  };
  useWindowOpen({ isOpen, onOpenChange: changeOpen, route: WindowName.NOTIFICATIONS });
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
            route={WindowName.NOTIFICATIONS}
            unreadCount={unreadCount}
            view={view}
          />
        </Suspense>
      ) : null}
    </>
  );
}

function useLiveNotifications(): LiveNotifications {
  const [view, setView] = useState<NotificationsView | null>(null);
  useEffect(() => {
    let isMounted = true;
    const refresh = async (): Promise<void> => {
      const next = await loadNotifications();
      if (isMounted) {
        setView(next);
      }
    };
    refresh().catch(reportError);
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        refresh().catch(reportError);
      }
    }, REFRESH_INTERVAL_IN_MILLISECONDS);
    const announcements = spacedCalls(() => {
      refresh().catch(reportError);
    }, REFRESH_SPACING_IN_MILLISECONDS);
    const hangUp = keptConnection(announcements.call);
    return (): void => {
      isMounted = false;
      announcements.stop();
      clearInterval(timer);
      hangUp();
    };
  }, []);
  return [view, setView];
}

function keptConnection(onMessage: () => void): () => void {
  let isKept = true;
  let socket: WebSocket | null = null;
  let reconnection: ReturnType<typeof setTimeout> | number = 0;
  const connect = (): void => {
    socket = new WebSocket(liveAddress());
    socket.addEventListener('message', onMessage);
    socket.addEventListener('close', () => {
      if (isKept) {
        reconnection = setTimeout(connect, RECONNECT_DELAY_IN_MILLISECONDS);
      }
    });
  };
  connect();
  return (): void => {
    isKept = false;
    clearTimeout(reconnection);
    socket?.close();
  };
}

function liveAddress(): string {
  const address = new URL(LIVE_NOTIFICATIONS_PATH, location.href);
  address.protocol = address.protocol === 'https:' ? 'wss:' : 'ws:';
  return String(address);
}

type LiveNotifications = readonly [NotificationsView | null, (view: NotificationsView) => void];
