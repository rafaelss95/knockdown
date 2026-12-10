import type { JSX } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import type { FeedEntry } from "#source/contract/shared.ts";
import { activityDetail } from "#source/client/activity.ts";
import { undoMove } from "#source/client/api/lots.ts";
import { problemsOf } from "#source/client/api/transport.ts";
import { activityLabel, copy } from "#source/client/copy.ts";
import { formatDateTime } from "#source/client/format.ts";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { lotPath } from "#source/client/paths.ts";

export function ActivityFeed(props: ActivityFeedProps): JSX.Element {
  const [problems, setProblems] = createSignal<readonly string[]>([]);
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
    <aside aria-labelledby="activity-title" class="panel">
      <h2 id="activity-title">{copy.activityTitle}</h2>
      <ProblemList problems={problems()} />
      <Show fallback={<p class="muted">{copy.emptyActivity}</p>} when={props.feed.length > 0}>
        <ol class="activity">
          <For each={props.feed}>{(entry) => <FeedItem entry={entry} onUndo={undo} />}</For>
        </ol>
      </Show>
    </aside>
  );
}

function FeedItem(props: FeedItemProps): JSX.Element {
  return (
    <li>
      <span>{activityLabel(props.entry.activity.kind)}</span>{" "}
      <Show when={props.entry.opportunity}>
        {(opportunity) => <a href={lotPath(opportunity().id)}>{opportunity().lot.address}</a>}
      </Show>{" "}
      <span>{activityDetail(props.entry.activity)}</span>{" "}
      <span class="muted">{formatDateTime(props.entry.activity.createdAt)}</span>
      <Show when={props.entry.canUndo ? props.entry.activity.opportunityId : null}>
        {(opportunityId) => (
          <>
            {" "}
            <button
              class="button button-quiet"
              onClick={() => props.onUndo(opportunityId())}
              type="button"
            >
              {copy.undo}
            </button>
          </>
        )}
      </Show>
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
