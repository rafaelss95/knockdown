import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import type { NotificationsView } from '#source/contract/api';
import type { NotificationEntry } from '#source/contract/shared';
import { activityDetail } from '#source/client/activity';
import { undoMove } from '#source/client/api/lots';
import {
  loadNotifications,
  readNotification,
  readNotifications,
  unreadNotification,
} from '#source/client/api/people';
import { problemsOf } from '#source/client/api/transport';
import {
  activityLabel,
  copy,
  groupNamedText,
  notificationsLabel,
  notificationTitle,
  unreadBadgeText,
} from '#source/client/copy';
import {
  Button,
  ButtonSize,
  ButtonTone,
  IconButton,
  IconButtonShape,
} from '#source/client/design-system/button';
import { Sheet } from '#source/client/design-system/dialog';
import { BellIcon, CheckIcon, CircleDotIcon } from '#source/client/design-system/icon';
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
  const unreadCount = view?.unreadCount ?? 0;
  return (
    <>
      <IconButton
        badge={unreadBadgeText(unreadCount)}
        icon={BellIcon}
        label={notificationsLabel(unreadCount)}
        onClick={() => setIsOpen(true)}
        shape={IconButtonShape.SQUARE}
        tooltip={copy.notification.title}
      />
      <Sheet
        headAction={
          unreadCount === 0 ? null : (
            <Button
              onClick={async () => setView(await readNotifications())}
              size={ButtonSize.SMALL}
              tone={ButtonTone.TEXT}
            >
              {copy.notification.markAllRead}
            </Button>
          )
        }
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        route={NOTIFICATIONS_ROUTE}
        title={copy.notification.title}
      >
        <NotificationList entries={view?.entries ?? []} onView={setView} />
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
      props.onView(await loadNotifications());
    } catch (error) {
      setProblems(problemsOf(error));
    }
  };
  if (props.entries.length === 0) {
    return (
      <Paragraph size={TextSize.SMALL} tone={TextTone.SOFT}>
        {copy.notification.empty}
      </Paragraph>
    );
  }
  return (
    <>
      <ProblemList problems={problems} />
      <Timeline>
        {props.entries.map((entry) => (
          <NotificationItem
            entry={entry}
            key={contentKey(entry)}
            onUndo={undo}
            onView={props.onView}
          />
        ))}
      </Timeline>
    </>
  );
}

function NotificationItem(props: NotificationItemProps): ReactNode {
  const { activity, lotAddress } = props.entry;
  const title = notificationTitle(props.entry.actorName, activityLabel(activity.kind));
  const detail = [groupNamedText(props.entry.groupName), activityDetail(activity)]
    .filter((part) => part.length > 0)
    .join(' · ');
  const undoneId = props.entry.canUndo ? activity.opportunityId : null;
  const { activityNumber, isUnread } = props.entry;
  const markRead = async (): Promise<void> => {
    props.onView(await readNotification(activityNumber));
  };
  return (
    <TimelineItem
      actions={
        <>
          {undoneId == null ? null : (
            <Button
              onClick={async () => props.onUndo(undoneId)}
              size={ButtonSize.SMALL}
              tone={ButtonTone.SECONDARY}
            >
              {copy.action.undo}
            </Button>
          )}
          <IconButton
            icon={isUnread ? CheckIcon : CircleDotIcon}
            label={`${isUnread ? copy.notification.markRead : copy.notification.markUnread}: ${title}`}
            onClick={async () =>
              isUnread ? markRead() : props.onView(await unreadNotification(activityNumber))
            }
            shape={IconButtonShape.SQUARE}
            tooltip={isUnread ? copy.notification.markRead : copy.notification.markUnread}
          />
        </>
      }
      dateTime={activity.createdAt}
      detail={detail}
      icon={activityIcon(activity.kind)}
      isHighlighted={props.entry.isUnread}
      momentText={formatShortMoment(activity.createdAt)}
      title={
        <>
          {title}
          {lotAddress == null || activity.opportunityId == null ? null : (
            <TextLink
              href={lotPath(activity.opportunityId)}
              onFollow={() => {
                void markRead();
              }}
            >
              {lotAddress}
            </TextLink>
          )}
        </>
      }
    />
  );
}

type NotificationItemProps = {
  entry: NotificationEntry;
  onUndo: (opportunityId: string) => Promise<void>;
  onView: (view: NotificationsView) => void;
};

type NotificationListProps = {
  entries: readonly NotificationEntry[];
  onView: (view: NotificationsView) => void;
};
