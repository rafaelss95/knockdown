import type { ReactNode } from 'react';
import { useState } from 'react';
import type { FeedEntry } from '#source/contract/shared.ts';
import { activityDetail } from '#source/client/activity.ts';
import { undoMove } from '#source/client/api/lots.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import { activityLabel, copy } from '#source/client/copy.ts';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button.tsx';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';
import { ProblemList } from '#source/client/design-system/problem-list.tsx';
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
    <div className="feed">
      <ProblemList problems={problems} />
      {props.feed.length > 0 ? (
        <ol className="feed-list">
          {props.feed.map((entry) => (
            <FeedItem key={contentKey(entry)} entry={entry} onUndo={undo} />
          ))}
        </ol>
      ) : (
        <p className="panel-note">{copy.emptyActivity}</p>
      )}
    </div>
  );
}

function FeedItem(props: FeedItemProps): ReactNode {
  const { activity, opportunity } = props.entry;
  const detail = activityDetail(activity);
  const undoneId = props.entry.canUndo ? activity.opportunityId : null;
  return (
    <li className="feed-item">
      <span className="feed-icon" data-automatic={activity.isAutomatic ? 'true' : undefined}>
        <Icon kind={activityIcon(activity.kind)} />
      </span>
      <div className="feed-text">
        <p className="feed-title">
          {activityLabel(activity.kind)}
          {activity.isAutomatic ? <span className="feed-badge">{copy.automaticEntry}</span> : null}
          {opportunity == null ? null : (
            <a className="feed-lot" href={lotPath(opportunity.id)}>
              {opportunity.lot.address}
            </a>
          )}
        </p>
        {detail.length === 0 ? null : <p className="feed-detail">{detail}</p>}
      </div>
      <div className="feed-side">
        <time className="feed-time" dateTime={activity.createdAt}>
          {formatShortMoment(activity.createdAt)}
        </time>
        {undoneId == null ? null : (
          <Button
            onClick={() => props.onUndo(undoneId)}
            size={ButtonSize.SMALL}
            tone={ButtonTone.SECONDARY}
          >
            {copy.undo}
          </Button>
        )}
      </div>
    </li>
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
    case ActivityKind.LOT_CHANGED:
      return IconKind.PEN;
    case ActivityKind.LOT_CREATED:
      return IconKind.PLUS;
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
