import type { JSX } from "@solidjs/web";
import { useParams } from "@solidjs/router";
import { createMemo, For } from "solid-js";
import { loadBoard } from "#source/client/api/groups.ts";
import { boardColumnLabel, boardRuleLabel } from "#source/client/copy.ts";
import { lotTitle } from "#source/client/lot-summary.ts";
import { usePageTitle } from "#source/client/page-title.ts";
import { MiniRuler } from "#source/client/parts/mini-ruler.tsx";
import { lotPath } from "#source/client/paths.ts";
import { boardColumns } from "#source/domain/board.ts";

export function BoardScreen(): JSX.Element {
  const params = useParams();
  const view = createMemo(async () => loadBoard(params["groupId"] ?? ""));
  usePageTitle(() => view().group.name);
  return (
    <>
      <h1>{view().group.name}</h1>
      <div class="board">
        <For each={boardColumns()}>
          {(column) => (
            <section class="board-column">
              <h2>{boardColumnLabel(column)}</h2>
              <p class="muted">{boardRuleLabel(column)}</p>
              <ul class="cards">
                <For each={view().items.filter((item) => item.opportunity.boardColumn === column)}>
                  {(item) => (
                    <li class="card">
                      <a href={lotPath(item.opportunity.id)}>{lotTitle(item.opportunity.lot)}</a>
                      <MiniRuler analysis={item.analysis} />
                    </li>
                  )}
                </For>
              </ul>
            </section>
          )}
        </For>
      </div>
    </>
  );
}
