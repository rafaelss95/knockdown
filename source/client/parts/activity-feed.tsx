import type { ReactNode } from 'react';
import { useState } from 'react';
import type { FeedEntry } from '#source/contract/shared.ts';
import { activityDetail } from '#source/client/activity.ts';
import { undoMove } from '#source/client/api/lots.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import { activityLabel, copy } from '#source/client/copy.ts';
import { formatDateTime } from '#source/client/format.ts';
import { contentKey } from '#source/client/keys.ts';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { lotPath } from '#source/client/paths.ts';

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
    <aside aria-labelledby="activity-title" className="panel">
      <h2 id="activity-title">{copy.activityTitle}</h2>
      <ProblemList problems={problems} />
      {props.feed.length > 0 ? (
        <ol className="activity">
          {props.feed.map((entry) => (
            <FeedItem key={contentKey(entry)} entry={entry} onUndo={undo} />
          ))}
        </ol>
      ) : (
        <p className="muted">{copy.emptyActivity}</p>
      )}
    </aside>
  );
}

function FeedItem(props: FeedItemProps): ReactNode {
  return (
    <li>
      <span>{activityLabel(props.entry.activity.kind)}</span>{' '}
      {props.entry.opportunity ? (
        <a href={lotPath(props.entry.opportunity.id)}>{props.entry.opportunity.lot.address}</a>
      ) : null}{' '}
      <span>{activityDetail(props.entry.activity)}</span>{' '}
      <span className="muted">{formatDateTime(props.entry.activity.createdAt)}</span>
      {((opportunityId) =>
        opportunityId ? (
          <>
            {' '}
            <button
              className="button button-quiet"
              onClick={() => props.onUndo(opportunityId)}
              type="button"
            >
              {copy.undo}
            </button>
          </>
        ) : null)(props.entry.canUndo ? props.entry.activity.opportunityId : null)}
    </li>
  );
}

type ActivityFeedProps = {
  feed: readonly FeedEntry[];
  onChanged: () => void;
};

type FeedItemProps = {
  entry: FeedEntry;
  onUndo: (opportunityId: string) => Promise<void>;
};
