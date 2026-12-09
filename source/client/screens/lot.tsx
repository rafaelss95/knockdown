import type { JSX } from "@solidjs/web";
import { useParams } from "@solidjs/router";
import { createMemo, createSignal } from "solid-js";
import type { LotPageView } from "#source/contract/api.ts";
import { loadLot } from "#source/client/api/lots.ts";
import { useCurrentGroup } from "#source/client/current-group.ts";
import { lotTitle } from "#source/client/lot-summary.ts";
import { usePageTitle } from "#source/client/page-title.ts";
import { ChecklistPanel } from "#source/client/parts/checklist-panel.tsx";
import { CostSheet } from "#source/client/parts/cost-sheet.tsx";
import { DealRuler } from "#source/client/parts/deal-ruler.tsx";
import { DebtsPanel } from "#source/client/parts/debts-panel.tsx";
import { DocumentsPanel } from "#source/client/parts/documents-panel.tsx";
import { LotFacts } from "#source/client/parts/lot-facts.tsx";
import { LotHeader } from "#source/client/parts/lot-header.tsx";
import { ResultsPanel } from "#source/client/parts/results-panel.tsx";
import { ReviewsPanel } from "#source/client/parts/reviews-panel.tsx";
import { SaleTermsPanel } from "#source/client/parts/sale-terms-panel.tsx";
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
          <LotFacts onView={show} view={view()} />
          <SaleTermsPanel onView={show} view={view()} />
          <ChecklistPanel onView={show} view={view()} />
          <DebtsPanel onView={show} view={view()} />
          <ReviewsPanel onView={show} view={view()} />
        </div>
        <div class="stack">
          <DocumentsPanel onView={show} view={view()} />
        </div>
      </div>
    </>
  );
}
