import type { ReactNode } from 'react';
import { useState } from 'react';
import type { NotificationsView } from '#source/contract/api';
import type { NotificationEntry } from '#source/contract/shared';
import { activityDetail } from '#source/client/activity';
import { undoMove } from '#source/client/api/lots';
import { loadNotifications, readNotification, unreadNotification } from '#source/client/api/people';
import { problemsOf } from '#source/client/api/transport';
import { activityLabel, copy, groupNamedText, notificationTitle } from '#source/client/copy';
import {
  Button,
  ButtonSize,
  ButtonTone,
  IconButton,
  IconButtonShape,
} from '#source/client/design-system/button';
import { CheckIcon, CircleDotIcon } from '#source/client/design-system/icon';
import { ProblemList } from '#source/client/design-system/problem-list';
import { TextLink } from '#source/client/design-system/text-link';
import { Timeline, TimelineItem } from '#source/client/design-system/timeline';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { activityIcon } from '#source/client/features/common/activity-icon';
import { formatShortMoment } from '#source/client/format';
import { contentKey } from '#source/client/keys';
import { reloadEveryView } from '#source/client/loaded-view';
import { lotPath } from '#source/client/paths';

export function NotificationList(props: NotificationListProps): ReactNode {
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
      title={title}
      titleLink={
        lotAddress == null || activity.opportunityId == null ? null : (
          <TextLink
            href={lotPath(activity.opportunityId)}
            onFollow={() => {
              void markRead();
            }}
          >
            {lotAddress}
          </TextLink>
        )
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
