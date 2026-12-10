import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import type { LotPageView } from "#source/contract/api.ts";
import { costsCsvPath, resumeMoves } from "#source/client/api/lots.ts";
import { boardColumnLabel, copy } from "#source/client/copy.ts";
import { lotFactsText, lotPricesText, lotTitle, mapLink } from "#source/client/lot-summary.ts";
import { LotPhoto } from "#source/client/parts/lot-photo.tsx";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { StageDeadline } from "#source/client/parts/stage-deadline.tsx";
import { createViewAction } from "#source/client/parts/view-action.ts";
import { dossierPath, lotPath } from "#source/client/paths.ts";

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
      <LotPhoto isLarge lot={props.view.opportunity.lot} />
      <h1>{lotTitle(props.view.opportunity.lot)}</h1>
      <p class="muted">{lotFactsText(props.view.opportunity.lot)}</p>
      <p>{lotPricesText(props.view.opportunity.lot)}</p>
      <StageDeadline showsMissing showsPrice stage={props.view.analysis.upcomingStage} />
      <Show when={props.view.clashingLots.length > 0}>
        <p class="warning">
          {copy.clashingLots}{" "}
          <For each={props.view.clashingLots}>
            {(lot, index) => (
              <>
                {index() > 0 ? ", " : ""}
                <a href={lotPath(lot.opportunityId)}>{lot.address}</a>
              </>
            )}
          </For>
        </p>
      </Show>
      <p>
        <Show when={props.view.opportunity.lot.link.length > 0}>
          <a href={props.view.opportunity.lot.link} rel="noreferrer" target="_blank">
            {copy.source}
          </a>{" "}
          ·{" "}
        </Show>
        <a href={mapLink(props.view.opportunity.lot)} rel="noreferrer" target="_blank">
          {copy.openMap}
        </a>{" "}
        · <a href={dossierPath(props.view.opportunity.id)}>{copy.dossier}</a> ·{" "}
        <a href={costsCsvPath(props.view.opportunity.id)}>{copy.downloadCosts}</a>
      </p>
    </header>
  );
}

type LotHeaderProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
