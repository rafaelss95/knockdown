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
import { useFailureRetry } from '#source/client/design-system/infinite-list';
import { ListSentinel } from '#source/client/design-system/list-sentinel';
import { ProblemList } from '#source/client/design-system/problem-list';
import { TextLink } from '#source/client/design-system/text-link';
import { Timeline } from '#source/client/design-system/timeline';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import { activityIcon } from '#source/client/features/common/activity-icon';
import { formatShortMoment } from '#source/client/format';
import { contentKey } from '#source/client/keys';
import { reloadEveryView } from '#source/client/loaded-view';
import { lotPath } from '#source/client/paths';
import { activityLabel } from '#source/client/texts/group-labels';
import { groupNamedText } from '#source/client/texts/group-texts';
import { notificationTitle } from '#source/client/texts/sentences';

export function NotificationList(props: NotificationListProps): ReactNode {
  const { entries, hasMore, isLoading, isWatching, loadOlder, mark, problems, undo } =
    useNotificationEntries(props);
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
      <Timeline.Root>
        {entries.map((entry) => (
          <NotificationItem entry={entry} key={contentKey(entry)} onMark={mark} onUndo={undo} />
        ))}
      </Timeline.Root>
      {hasMore ? (
        <ListSentinel
          isLoading={isLoading}
          isWatching={isWatching}
          loadingText={copy.notification.loadingMore}
          onReached={loadOlder}
        />
      ) : null}
    </>
  );
}

function shownEntries(
  first: ReadonlyArray<NotificationEntry>,
  older: ReadonlyArray<NotificationEntry>,
): ReadonlyArray<NotificationEntry> {
  const byNumber = new Map<number, NotificationEntry>();
  for (const entry of [older, first].flat()) {
    byNumber.set(entry.activityNumber, entry);
  }
  return [...byNumber.values()].toSorted((one, other) => other.activityNumber - one.activityNumber);
}

function NotificationItem(props: NotificationItemProps): ReactNode {
  const { activity, lotAddress } = props.entry;
  const title = notificationTitle(props.entry.actorName, activityLabel(activity.kind));
  const detail = [groupNamedText(props.entry.groupName), activityDetail(activity)]
    .filter((part) => part.length > 0)
    .join(' · ');
  const undoneId = props.entry.canUndo ? activity.opportunityId : null;
  const { activityNumber, isUnread } = props.entry;
  const markRead = (): Promise<void> => props.onMark(activityNumber, true);
  return (
    <Timeline.Item
      actions={
        <>
          {undoneId == null ? null : (
            <Button
              look={ButtonLook.SECONDARY}
              onClick={() => props.onUndo(undoneId)}
              size={ButtonSize.SMALL}
            >
              {copy.action.undo}
            </Button>
          )}
          <ReadButton
            isUnread={isUnread}
            onClick={() => props.onMark(activityNumber, isUnread)}
            title={title}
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
              markRead().catch(reportError);
            }}
          >
            {lotAddress}
          </TextLink>
        )
      }
    />
  );
}

function useNotificationEntries(props: NotificationListProps): NotificationEntries {
  const { onView } = props;
  const [older, setOlder] = useState<ReadonlyArray<NotificationEntry>>([]);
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
  const mark = async (activityNumber: number, isRead: boolean): Promise<void> => {
    onView(await (isRead ? readNotification(activityNumber) : unreadNotification(activityNumber)));
    setOlder((shown) =>
      shown.map((entry) =>
        entry.activityNumber === activityNumber ? { ...entry, isUnread: !isRead } : entry,
      ),
    );
  };
  const { problems, undo } = useUndoneMoves(onView);
  return {
    entries,
    hasMore,
    isLoading,
    isWatching: !failure.hasFailed && !isLoading,
    loadOlder,
    mark,
    problems,
    undo,
  };
}

function ReadButton({ isUnread, onClick, title }: ReadButtonProps): ReactNode {
  const label = isUnread ? copy.notification.markRead : copy.notification.markUnread;
  return (
    <IconButton
      icon={isUnread ? CheckIcon : CircleDotIcon}
      label={`${label}: ${title}`}
      onClick={onClick}
      shape={IconButtonShape.SQUARE}
      tooltip={label}
    />
  );
}

function useUndoneMoves(onView: (view: NotificationsView) => void): UndoneMoves {
  const [problems, setProblems] = useState<ReadonlyArray<string>>([]);
  const undo = async (opportunityId: string): Promise<void> => {
    try {
      await undoMove(opportunityId);
      setProblems([]);
      reloadEveryView();
      onView(await loadNotifications());
    } catch (error) {
      setProblems(problemsOf(error));
    }
  };
  return { problems, undo };
}

type NotificationEntries = {
  entries: ReadonlyArray<NotificationEntry>;
  hasMore: boolean;
  isLoading: boolean;
  isWatching: boolean;
  loadOlder: () => Promise<void>;
  mark: (activityNumber: number, isRead: boolean) => Promise<void>;
  problems: ReadonlyArray<string>;
  undo: (opportunityId: string) => Promise<void>;
};

type NotificationItemProps = {
  entry: NotificationEntry;
  onMark: (activityNumber: number, isRead: boolean) => Promise<void>;
  onUndo: (opportunityId: string) => Promise<void>;
};

type NotificationListProps = {
  entries: ReadonlyArray<NotificationEntry>;
  hasMore: boolean;
  onView: (view: NotificationsView) => void;
};

type ReadButtonProps = { isUnread: boolean; onClick: () => Promise<void>; title: string };

type UndoneMoves = {
  problems: ReadonlyArray<string>;
  undo: (opportunityId: string) => Promise<void>;
};
