import type { JSX } from '@solidjs/web';
import { useParams } from '@solidjs/router';
import { createMemo, createSignal } from 'solid-js';
import type { LotPageView } from '#source/contract/api.ts';
import { loadLot } from '#source/client/api/lots.ts';
import { useCurrentGroup } from '#source/client/current-group.ts';
import { lotTitle } from '#source/client/lot-summary.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { AfterAuctionPanel } from '#source/client/parts/after-auction-panel.tsx';
import { BidsPanel } from '#source/client/parts/bids-panel.tsx';
import { ChecklistPanel } from '#source/client/parts/checklist-panel.tsx';
import { ComparablesPanel } from '#source/client/parts/comparables-panel.tsx';
import { CostSheet } from '#source/client/parts/cost-sheet.tsx';
import { DealPanel } from '#source/client/parts/deal-panel.tsx';
import { DealRuler } from '#source/client/parts/deal-ruler.tsx';
import { DealTermsPanel } from '#source/client/parts/deal-terms-panel.tsx';
import { DebtsPanel } from '#source/client/parts/debts-panel.tsx';
import { DecisionPanel } from '#source/client/parts/decision-panel.tsx';
import { DocumentsPanel } from '#source/client/parts/documents-panel.tsx';
import { LotFacts } from '#source/client/parts/lot-facts.tsx';
import { LotHeader } from '#source/client/parts/lot-header.tsx';
import { HistoryPanel, LotActivityPanel } from '#source/client/parts/lot-records.tsx';
import { MovePanel } from '#source/client/parts/move-panel.tsx';
import { RecordReadingPanel } from '#source/client/parts/record-reading-panel.tsx';
import { ResultsPanel } from '#source/client/parts/results-panel.tsx';
import { ReviewsPanel } from '#source/client/parts/reviews-panel.tsx';
import { SaleTermsPanel } from '#source/client/parts/sale-terms-panel.tsx';
import { ScenarioForm } from '#source/client/parts/scenario-form.tsx';
import { TasksPanel } from '#source/client/parts/tasks-panel.tsx';
import { VerdictPanel } from '#source/client/parts/verdict-panel.tsx';

export function LotScreen(): JSX.Element {
  const params = useParams();
  const opportunityId = createMemo(() => params['opportunityId'] ?? '');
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
          <VerdictPanel analysis={view().analysis} />
          <DealRuler analysis={view().analysis} opportunityId={opportunityId()} />
          <ResultsPanel analysis={view().analysis} />
          <CostSheet analysis={view().analysis} onView={show} opportunityId={opportunityId()} />
          <ScenarioForm
            onView={show}
            opportunityId={opportunityId()}
            scenario={view().analysis.scenario}
          />
          <ComparablesPanel onView={show} view={view()} />
          <LotFacts onView={show} view={view()} />
          <SaleTermsPanel onView={show} view={view()} />
          <RecordReadingPanel onView={show} view={view()} />
          <ChecklistPanel onView={show} view={view()} />
          <DebtsPanel onView={show} view={view()} />
          <ReviewsPanel onView={show} view={view()} />
        </div>
        <div class="stack">
          <TasksPanel view={view()} />
          <DealPanel onView={show} view={view()} />
          <DealTermsPanel onView={show} view={view()} />
          <DecisionPanel onView={show} view={view()} />
          <BidsPanel onView={show} view={view()} />
          <AfterAuctionPanel view={view()} />
          <DocumentsPanel onView={show} view={view()} />
          <MovePanel onView={show} view={view()} />
          <HistoryPanel view={view()} />
          <LotActivityPanel view={view()} />
        </div>
      </div>
    </>
  );
}
