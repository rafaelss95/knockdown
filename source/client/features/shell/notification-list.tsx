import type { ReactNode } from 'react';
import { useState } from 'react';
import type { NotificationsView } from '#source/contract/api';
import type { NotificationEntry } from '#source/contract/shared';
import { activityDetail } from '#source/client/activity';
import { undoMove } from '#source/client/api/lots';
import { loadNotifications, readNotification, unreadNotification } from '#source/client/api/people';
import { problemsOf } from '#source/client/api/transport';
import { copy } from '#source/client/copy';
import {
  Button,
  ButtonSize,
  ButtonLook,
  IconButton,
  IconButtonShape,
} from '#source/client/design-system/button';
import { CheckIcon, CircleDotIcon } from '#source/client/design-system/icon';
import { useFailureRetry, useSentinel } from '#source/client/design-system/infinite-list';
import { ListSentinel } from '#source/client/design-system/list-sentinel';
import { ProblemList } from '#source/client/design-system/problem-list';
import { TextLink } from '#source/client/design-system/text-link';
import { Timeline, TimelineItem } from '#source/client/design-system/timeline';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import { activityIcon } from '#source/client/features/common/activity-icon';
import { formatShortMoment } from '#source/client/format';
import { contentKey } from '#source/client/keys';
import { reloadEveryView } from '#source/client/loaded-view';
import { lotPath } from '#source/client/paths';
import { activityLabel } from '#source/client/texts/group-labels';
import { groupNamedText, notificationTitle } from '#source/client/texts/sentences';

export function NotificationList(props: NotificationListProps): ReactNode {
  const [problems, setProblems] = useState<readonly string[]>([]);
  const [older, setOlder] = useState<readonly NotificationEntry[]>([]);
  const [hasMoreOlder, setHasMoreOlder] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const failure = useFailureRetry();
  const entries = shownEntries(props.entries, older);
  const hasMore = hasMoreOlder ?? props.hasMore;
  const loadOlder = async (): Promise<void> => {
    const last = entries.at(-1);
    if (last == null) {
      return;
    }
    setIsLoading(true);
    try {
      const page = await loadNotifications(last.activityNumber);
      setOlder((shown) => [shown, entries, page.entries].flat());
      setHasMoreOlder(page.hasMore);
    } catch {
      failure.fail();
    } finally {
      setIsLoading(false);
    }
  };
  const sentinel = useSentinel(hasMore && !failure.hasFailed && !isLoading, () => {
    void loadOlder();
  });
  const mark = async (activityNumber: number, isRead: boolean): Promise<void> => {
    props.onView(
      await (isRead ? readNotification(activityNumber) : unreadNotification(activityNumber)),
    );
    setOlder((shown) =>
      shown.map((entry) =>
        entry.activityNumber === activityNumber ? markedEntry(entry, !isRead) : entry,
      ),
    );
  };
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
  if (entries.length === 0) {
    return (
      <Paragraph size={TextSize.SMALL} tone={Emphasis.SOFT}>
        {copy.notification.empty}
      </Paragraph>
    );
  }
  return (
    <>
      <ProblemList problems={problems} />
      <Timeline>
        {entries.map((entry) => (
          <NotificationItem entry={entry} key={contentKey(entry)} onMark={mark} onUndo={undo} />
        ))}
      </Timeline>
      {hasMore ? (
        <ListSentinel
          isLoading={isLoading}
          loadingText={copy.notification.loadingMore}
          sentinel={sentinel}
        />
      ) : null}
    </>
  );
}

function shownEntries(
  first: readonly NotificationEntry[],
  older: readonly NotificationEntry[],
): readonly NotificationEntry[] {
  const byNumber = new Map<number, NotificationEntry>();
  for (const entry of [older, first].flat()) {
    byNumber.set(entry.activityNumber, entry);
  }
  return [...byNumber.values()].toSorted((one, other) => other.activityNumber - one.activityNumber);
}

function markedEntry(entry: NotificationEntry, isUnread: boolean): NotificationEntry {
  return {
    activity: entry.activity,
    activityNumber: entry.activityNumber,
    actorName: entry.actorName,
    canUndo: entry.canUndo,
    groupName: entry.groupName,
    isUnread,
    lotAddress: entry.lotAddress,
  };
}

function NotificationItem(props: NotificationItemProps): ReactNode {
  const { activity, lotAddress } = props.entry;
  const title = notificationTitle(props.entry.actorName, activityLabel(activity.kind));
  const detail = [groupNamedText(props.entry.groupName), activityDetail(activity)]
    .filter((part) => part.length > 0)
    .join(' · ');
  const undoneId = props.entry.canUndo ? activity.opportunityId : null;
  const { activityNumber, isUnread } = props.entry;
  const markRead = async (): Promise<void> => props.onMark(activityNumber, true);
  return (
    <TimelineItem
      actions={
        <>
          {undoneId == null ? null : (
            <Button
              look={ButtonLook.SECONDARY}
              onClick={async () => props.onUndo(undoneId)}
              size={ButtonSize.SMALL}
            >
              {copy.action.undo}
            </Button>
          )}
          <IconButton
            icon={isUnread ? CheckIcon : CircleDotIcon}
            label={`${isUnread ? copy.notification.markRead : copy.notification.markUnread}: ${title}`}
            onClick={async () => props.onMark(activityNumber, isUnread)}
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
  onMark: (activityNumber: number, isRead: boolean) => Promise<void>;
  onUndo: (opportunityId: string) => Promise<void>;
};

type NotificationListProps = {
  entries: readonly NotificationEntry[];
  hasMore: boolean;
  onView: (view: NotificationsView) => void;
};
