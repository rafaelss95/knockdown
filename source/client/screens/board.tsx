import type { JSX } from "@solidjs/web";
import { createMemo, For, Show } from "solid-js";
import type { OpportunityListItem } from "#source/contract/shared.ts";
import { loadBoard } from "#source/client/api/groups.ts";
import { Badge } from "#source/client/components/badge.tsx";
import { Card } from "#source/client/components/card.tsx";
import { boardColumnLabel, copy, verdictLabel } from "#source/client/copy.ts";
import { currentGroupId, storedGroupId } from "#source/client/current-group.ts";
import { usePageTitle } from "#source/client/page-title.ts";
import { SelectGroupPanel } from "#source/client/parts/select-group.tsx";
import { verdictTone } from "#source/client/parts/tone.ts";
import { lotPath } from "#source/client/paths.ts";
import { BoardColumn } from "#source/domain/board.ts";

export function BoardScreen(): JSX.Element {
  usePageTitle(() => copy.triage);
  const groupId = createMemo(() => currentGroupId() ?? storedGroupId());
  const view = createMemo(async () => loadBoard(groupId() ?? ""));
  return (
    <Show when={groupId() != null} fallback={<SelectGroupPanel />}>
      <article class="page">
        <header class="page-header">
          <h1 class="page-title">{view().group.name}</h1>
        </header>
        <div class="board">
          <For each={Object.values(BoardColumn)}>
            {(column) => (
              <BoardColumnCard
                column={column}
                items={view().items.filter((item) => item.opportunity.boardColumn === column)}
              />
            )}
          </For>
        </div>
      </article>
    </Show>
  );
}

function BoardColumnCard(props: BoardColumnCardProps): JSX.Element {
  return (
    <Card>
      <h2>{boardColumnLabel(props.column)}</h2>
      <Show when={props.items.length > 0} fallback={<p class="muted">{copy.emptyOpportunities}</p>}>
        <ul class="stack">
          <For each={props.items}>
            {(item) => (
              <li>
                <a class="lot-title" href={lotPath(item.opportunity.id)}>
                  {item.opportunity.lot.address}
                </a>
                <Badge tone={verdictTone(item.analysis.judgment.verdict)}>
                  {verdictLabel(item.analysis.judgment.verdict)}
                </Badge>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </Card>
  );
}

type BoardColumnCardProps = {
  column: BoardColumn;
  items: readonly OpportunityListItem[];
};
