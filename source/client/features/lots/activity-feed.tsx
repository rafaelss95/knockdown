import type { ReactNode } from 'react';
import { useState } from 'react';
import type { FeedEntry } from '#source/contract/shared.ts';
import { activityDetail } from '#source/client/activity.ts';
import { undoMove } from '#source/client/api/lots.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import { activityLabel, copy } from '#source/client/copy.ts';
import { Badge, BadgeTone } from '#source/client/design-system/badge.tsx';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { Stack } from '#source/client/design-system/layout.tsx';
import { ProblemList } from '#source/client/design-system/problem-list.tsx';
import { TextLink } from '#source/client/design-system/text-link.tsx';
import { Timeline, TimelineItem } from '#source/client/design-system/timeline.tsx';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography.tsx';
import { formatShortMoment } from '#source/client/format.ts';
import { contentKey } from '#source/client/keys.ts';
import { lotPath } from '#source/client/paths.ts';
import { ActivityKind } from '#source/contract/shared.ts';

export function ActivityFeed(props: ActivityFeedProps): ReactNode {
  const [problems, setProblems] = useState<readonly string[]>([]);
  const undo = async (opportunityId: string): Promise<void> => {
    try {
      await undoMove(opportunityId);
      setProblems([]);
      props.onChanged();
    } catch (error) {
      setProblems(problemsOf(error));
    }
  };
  return (
    <Stack>
      <ProblemList problems={problems} />
      {props.feed.length > 0 ? (
        <Timeline>
          {props.feed.map((entry) => (
            <FeedItem key={contentKey(entry)} entry={entry} onUndo={undo} />
          ))}
        </Timeline>
      ) : (
        <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
          {copy.emptyActivity}
        </Paragraph>
      )}
    </Stack>
  );
}

function FeedItem(props: FeedItemProps): ReactNode {
  const { activity, opportunity } = props.entry;
  const detail = activityDetail(activity);
  const undoneId = props.entry.canUndo ? activity.opportunityId : null;
  return (
    <TimelineItem
      actions={
        undoneId == null ? null : (
          <Button
            onClick={() => props.onUndo(undoneId)}
            size={ButtonSize.SMALL}
            tone={ButtonTone.SECONDARY}
          >
            {copy.undo}
          </Button>
        )
      }
      dateTime={activity.createdAt}
      detail={detail.length === 0 ? null : detail}
      icon={activityIcon(activity.kind)}
      isHighlighted={activity.isAutomatic}
      momentText={formatShortMoment(activity.createdAt)}
      title={
        <>
          {activityLabel(activity.kind)}
          {activity.isAutomatic ? (
            <Badge tone={BadgeTone.WARNING}>{copy.automaticEntry}</Badge>
          ) : null}
          {opportunity == null ? null : (
            <TextLink href={lotPath(opportunity.id)}>{opportunity.lot.address}</TextLink>
          )}
        </>
      }
    />
  );
}

function activityIcon(kind: ActivityKind): IconKind {
  switch (kind) {
    case ActivityKind.BID_EDITED:
    case ActivityKind.BID_RECORDED:
    case ActivityKind.BID_UNDONE:
      return IconKind.HAMMER;
    case ActivityKind.CARD_MOVED:
      return IconKind.ARROW_RIGHT;
    case ActivityKind.CHECKLIST_ANSWERED:
      return IconKind.LIST_CHECKS;
    case ActivityKind.COMPARABLE_ADDED:
    case ActivityKind.COMPARABLE_REMOVED:
      return IconKind.MAP;
    case ActivityKind.COST_LINE_REMOVED:
    case ActivityKind.COST_LINE_SAVED:
      return IconKind.NUMBER;
    case ActivityKind.DAILY_RUN:
    case ActivityKind.LIST_CHECKED:
    case ActivityKind.LIST_IMPORTED:
      return IconKind.FILE_UP;
    case ActivityKind.DEAL_CHANGED:
    case ActivityKind.SETTINGS_CHANGED:
      return IconKind.USERS;
    case ActivityKind.DEBT_RECORDED:
    case ActivityKind.DEBT_REMOVED:
      return IconKind.ALERT;
    case ActivityKind.DOCUMENTS_CHANGED:
    case ActivityKind.RECORD_READ:
      return IconKind.FILE;
    case ActivityKind.LOT_ARCHIVED:
      return IconKind.DOWNLOAD;
    case ActivityKind.LOT_CHANGED:
      return IconKind.PEN;
    case ActivityKind.LOT_CREATED:
      return IconKind.PLUS;
    case ActivityKind.LOT_RESTORED:
      return IconKind.RESET;
    case ActivityKind.REVIEW_RECORDED:
    case ActivityKind.VOTE_CAST:
      return IconKind.CHECK;
    case ActivityKind.SALE_TERMS_CHANGED:
    case ActivityKind.SALE_TERMS_CHECKED:
      return IconKind.HISTORY;
    case ActivityKind.SCENARIO_CHANGED:
      return IconKind.DISCOUNT;
  }
}

type ActivityFeedProps = {
  feed: readonly FeedEntry[];
  onChanged: () => void;
};

type FeedItemProps = {
  entry: FeedEntry;
  onUndo: (opportunityId: string) => Promise<void>;
};
