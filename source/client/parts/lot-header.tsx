import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import type { LotPageView } from "#source/contract/api.ts";
import { costsCsvPath, resumeMoves } from "#source/client/api/lots.ts";
import { boardColumnLabel, copy } from "#source/client/copy.ts";
import { formatCalendarDate, formatMoney } from "#source/client/format.ts";
import { lotFactsText, lotPricesText, lotTitle } from "#source/client/lot-summary.ts";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { createViewAction } from "#source/client/parts/view-action.ts";
import { dossierPath } from "#source/client/paths.ts";

export function LotHeader(props: LotHeaderProps): JSX.Element {
  const action = createViewAction<LotPageView>((view) => props.onView(view));
  return (
    <header class="lot-header">
      <p class="label">{boardColumnLabel(props.view.opportunity.boardColumn)}</p>
      <Show when={props.view.opportunity.isHeld}>
        <p class="inline-form">
          <span class="muted">{copy.heldNote}</span>{" "}
          <button
            class="button button-quiet"
            disabled={action.isSaving()}
            onClick={() => action.run(async () => resumeMoves(props.view.opportunity.id))}
            type="button"
          >
            {copy.resumeMoves}
          </button>
        </p>
        <ProblemList problems={action.problems()} />
      </Show>
      <h1>{lotTitle(props.view.opportunity.lot)}</h1>
      <p class="muted">{lotFactsText(props.view.opportunity.lot)}</p>
      <p>{lotPricesText(props.view.opportunity.lot)}</p>
      <Show when={props.view.upcomingStage}>
        {(stage) => (
          <p>
            {copy.nextStage}: {formatCalendarDate(stage().startsOn)} ·{" "}
            {formatMoney(stage().minimumPriceInCents)}
          </p>
        )}
      </Show>
      <p>
        <Show when={props.view.opportunity.lot.link.length > 0}>
          <a href={props.view.opportunity.lot.link} rel="noreferrer" target="_blank">
            {copy.source}
          </a>{" "}
          ·{" "}
        </Show>
        <a href={dossierPath(props.view.opportunity.id)}>{copy.dossier}</a> ·{" "}
        <a href={costsCsvPath(props.view.opportunity.id)}>{copy.downloadCosts}</a>
      </p>
    </header>
  );
}

type LotHeaderProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
