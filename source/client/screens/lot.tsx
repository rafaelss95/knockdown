import type { JSX } from "@solidjs/web";
import { useParams } from "@solidjs/router";
import { createMemo, createSignal } from "solid-js";
import type { LotPageView } from "#source/contract/api.ts";
import { loadLot } from "#source/client/api/lots.ts";
import { useCurrentGroup } from "#source/client/current-group.ts";
import { lotTitle } from "#source/client/lot-summary.ts";
import { usePageTitle } from "#source/client/page-title.ts";
import { CostSheet } from "#source/client/parts/cost-sheet.tsx";
import { DealRuler } from "#source/client/parts/deal-ruler.tsx";
import { LotHeader } from "#source/client/parts/lot-header.tsx";
import { ResultsPanel } from "#source/client/parts/results-panel.tsx";
import { ScenarioForm } from "#source/client/parts/scenario-form.tsx";

export function LotScreen(): JSX.Element {
  const params = useParams();
  const opportunityId = createMemo(() => params["opportunityId"] ?? "");
  const [view, setView] = createSignal(async () => loadLot(opportunityId()));
  const show = (next: LotPageView): void => {
    setView(next);
  };
  usePageTitle(() => lotTitle(view().opportunity.lot));
  useCurrentGroup(() => view().opportunity.groupId);
  return (
    <>
      <LotHeader onView={show} view={view()} />
      <div class="split">
        <div class="stack">
          <DealRuler analysis={view().analysis} opportunityId={opportunityId()} />
          <ResultsPanel analysis={view().analysis} />
          <CostSheet analysis={view().analysis} onView={show} opportunityId={opportunityId()} />
          <ScenarioForm
            onView={show}
            opportunityId={opportunityId()}
            scenario={view().analysis.scenario}
          />
        </div>
      </div>
    </>
  );
}
