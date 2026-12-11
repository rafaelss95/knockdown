import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import type { NotificationsView } from '#source/contract/api';
import type { NotificationEntry } from '#source/contract/shared';
import { activityDetail } from '#source/client/activity';
import { undoMove } from '#source/client/api/lots';
import { loadNotifications, readNotifications } from '#source/client/api/people';
import { problemsOf } from '#source/client/api/transport';
import {
  activityLabel,
  copy,
  notificationsLabel,
  notificationTitle,
  unreadBadgeText,
} from '#source/client/copy';
import { Badge, BadgeTone } from '#source/client/design-system/badge';
import {
  Button,
  ButtonSize,
  ButtonTone,
  IconButton,
  IconButtonShape,
} from '#source/client/design-system/button';
import { Sheet } from '#source/client/design-system/dialog';
import { BellIcon } from '#source/client/design-system/icon';
import { ProblemList } from '#source/client/design-system/problem-list';
import { TextLink } from '#source/client/design-system/text-link';
import { Timeline, TimelineItem } from '#source/client/design-system/timeline';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { activityIcon } from '#source/client/features/common/activity-icon';
import { formatShortMoment } from '#source/client/format';
import { contentKey } from '#source/client/keys';
import { reloadEveryView } from '#source/client/loaded-view';
import { lotPath } from '#source/client/paths';
import { LIVE_NOTIFICATIONS_PATH } from '#source/contract/endpoints';

const NOTIFICATIONS_ROUTE = 'notifications';
const RECONNECT_DELAY_IN_MILLISECONDS = 30_000;
const REFRESH_INTERVAL_IN_MILLISECONDS = 60_000;

export function NotificationBell(): ReactNode {
  const [view, setView] = useState<NotificationsView | null>(null);
  const [isOpen, setIsOpen] = useState(false);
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
  const changeOpen = (isNowOpen: boolean): void => {
    setIsOpen(isNowOpen);
    if (!isNowOpen || view == null || view.unreadCount === 0) {
      return;
    }
    setView({ ...view, unreadCount: 0 });
    void readNotifications();
  };
  const unreadCount = view?.unreadCount ?? 0;
  return (
    <>
      <IconButton
        badge={unreadBadgeText(unreadCount)}
        icon={BellIcon}
        label={notificationsLabel(unreadCount)}
        onClick={() => changeOpen(true)}
        shape={IconButtonShape.SQUARE}
        tooltip={copy.notifications}
      />
      <Sheet
        isOpen={isOpen}
        onOpenChange={changeOpen}
        route={NOTIFICATIONS_ROUTE}
        title={copy.notifications}
      >
        <NotificationList entries={view?.entries ?? []} onUndone={setView} />
      </Sheet>
    </>
  );
}

function liveAddress(): string {
  const address = new URL(LIVE_NOTIFICATIONS_PATH, window.location.href);
  address.protocol = address.protocol === 'https:' ? 'wss:' : 'ws:';
  return address.toString();
}

function NotificationList(props: NotificationListProps): ReactNode {
  const [problems, setProblems] = useState<readonly string[]>([]);
  const undo = async (opportunityId: string): Promise<void> => {
    try {
      await undoMove(opportunityId);
      setProblems([]);
      reloadEveryView();
      props.onUndone(await loadNotifications());
    } catch (error) {
      setProblems(problemsOf(error));
    }
  };
  if (props.entries.length === 0) {
    return (
      <Paragraph size={TextSize.SMALL} tone={TextTone.SOFT}>
        {copy.emptyNotifications}
      </Paragraph>
    );
  }
  return (
    <>
      <ProblemList problems={problems} />
      <Timeline>
        {props.entries.map((entry) => (
          <NotificationItem entry={entry} key={contentKey(entry)} onUndo={undo} />
        ))}
      </Timeline>
    </>
  );
}

function NotificationItem(props: NotificationItemProps): ReactNode {
  const { activity, lotAddress } = props.entry;
  const detail = [props.entry.groupName, activityDetail(activity)]
    .filter((part) => part.length > 0)
    .join(' · ');
  const undoneId = props.entry.canUndo ? activity.opportunityId : null;
  return (
    <TimelineItem
      actions={
        undoneId == null ? null : (
          <Button
            onClick={async () => props.onUndo(undoneId)}
            size={ButtonSize.SMALL}
            tone={ButtonTone.SECONDARY}
          >
            {copy.undo}
          </Button>
        )
      }
      dateTime={activity.createdAt}
      detail={detail}
      icon={activityIcon(activity.kind)}
      isHighlighted={props.entry.isUnread}
      momentText={formatShortMoment(activity.createdAt)}
      title={
        <>
          {notificationTitle(props.entry.actorName, activityLabel(activity.kind))}
          {activity.isAutomatic ? (
            <Badge tone={BadgeTone.WARNING}>{copy.automaticEntry}</Badge>
          ) : null}
          {lotAddress == null || activity.opportunityId == null ? null : (
            <TextLink href={lotPath(activity.opportunityId)}>{lotAddress}</TextLink>
          )}
        </>
      }
    />
  );
}

type NotificationItemProps = {
  entry: NotificationEntry;
  onUndo: (opportunityId: string) => Promise<void>;
};

type NotificationListProps = {
  entries: readonly NotificationEntry[];
  onUndone: (view: NotificationsView) => void;
};
