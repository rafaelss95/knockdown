import type { ReactNode } from 'react';
import { useState } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import type { FeedEntry } from '#source/contract/shared';
import { activityDetail } from '#source/client/activity';
import { undoMove } from '#source/client/api/lots';
import { problemsOf } from '#source/client/api/transport';
import { activityLabel, copy } from '#source/client/copy';
import { Badge, BadgeTone } from '#source/client/design-system/badge';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button';
import {
  AlertIcon,
  ArrowRightIcon,
  CheckIcon,
  DiscountIcon,
  DownloadIcon,
  FileIcon,
  FileUpIcon,
  HammerIcon,
  HistoryIcon,
  ListChecksIcon,
  MapIcon,
  NumberIcon,
  PenIcon,
  PlusIcon,
  ResetIcon,
  UsersIcon,
} from '#source/client/design-system/icon';
import { Stack } from '#source/client/design-system/layout';
import { ProblemList } from '#source/client/design-system/problem-list';
import { TextLink } from '#source/client/design-system/text-link';
import { Timeline, TimelineItem } from '#source/client/design-system/timeline';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { formatShortMoment } from '#source/client/format';
import { contentKey } from '#source/client/keys';
import { lotPath } from '#source/client/paths';
import { ActivityKind } from '#source/contract/shared';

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
            <FeedItem entry={entry} key={contentKey(entry)} onUndo={undo} />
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

function activityIcon(kind: ActivityKind): IconComponent {
  switch (kind) {
    case ActivityKind.BID_EDITED:
    case ActivityKind.BID_RECORDED:
    case ActivityKind.BID_UNDONE:
      return HammerIcon;
    case ActivityKind.CARD_MOVED:
      return ArrowRightIcon;
    case ActivityKind.CHECKLIST_ANSWERED:
      return ListChecksIcon;
    case ActivityKind.COMPARABLE_ADDED:
    case ActivityKind.COMPARABLE_REMOVED:
      return MapIcon;
    case ActivityKind.COST_LINE_REMOVED:
    case ActivityKind.COST_LINE_SAVED:
      return NumberIcon;
    case ActivityKind.DAILY_RUN:
    case ActivityKind.LIST_CHECKED:
    case ActivityKind.LIST_IMPORTED:
      return FileUpIcon;
    case ActivityKind.DEAL_CHANGED:
    case ActivityKind.SETTINGS_CHANGED:
      return UsersIcon;
    case ActivityKind.DEBT_RECORDED:
    case ActivityKind.DEBT_REMOVED:
      return AlertIcon;
    case ActivityKind.DOCUMENTS_CHANGED:
    case ActivityKind.RECORD_READ:
      return FileIcon;
    case ActivityKind.LOT_ARCHIVED:
      return DownloadIcon;
    case ActivityKind.LOT_CHANGED:
      return PenIcon;
    case ActivityKind.LOT_CREATED:
      return PlusIcon;
    case ActivityKind.LOT_RESTORED:
      return ResetIcon;
    case ActivityKind.REVIEW_RECORDED:
    case ActivityKind.VOTE_CAST:
      return CheckIcon;
    case ActivityKind.SALE_TERMS_CHANGED:
    case ActivityKind.SALE_TERMS_CHECKED:
      return HistoryIcon;
    case ActivityKind.SCENARIO_CHANGED:
      return DiscountIcon;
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
