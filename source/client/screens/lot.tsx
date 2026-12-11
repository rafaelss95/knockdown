import type { ReactNode } from 'react';
import { useState } from 'react';
import { useParams } from 'react-router';
import type { LotPageView } from '#source/contract/api.ts';
import { loadLot } from '#source/client/api/lots.ts';
import { copy } from '#source/client/copy.ts';
import { useCurrentGroup } from '#source/client/current-group.ts';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { lotTitle } from '#source/client/lot-summary.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { AfterAuctionPanel } from '#source/client/parts/after-auction-panel.tsx';
import { BidsPanel } from '#source/client/parts/bids-panel.tsx';
import { CeilingPanel } from '#source/client/parts/ceiling-panel.tsx';
import { ChecklistPanel } from '#source/client/parts/checklist-panel.tsx';
import { ComparablesPanel } from '#source/client/parts/comparables-panel.tsx';
import { CostSheet } from '#source/client/parts/cost-sheet.tsx';
import { DealPanel } from '#source/client/parts/deal-panel.tsx';
import { DealRuler } from '#source/client/parts/deal-ruler.tsx';
import { DealTermsPanel } from '#source/client/parts/deal-terms-panel.tsx';
import { DebtsPanel } from '#source/client/parts/debts-panel.tsx';
import { DecisionPanel } from '#source/client/parts/decision-panel.tsx';
import { DocumentsPanel } from '#source/client/parts/documents-panel.tsx';
import { Loaded } from '#source/client/parts/loaded.tsx';
import { LotFacts } from '#source/client/parts/lot-facts.tsx';
import { LotHeader } from '#source/client/parts/lot-header.tsx';
import { HistoryPanel, LotActivityPanel } from '#source/client/parts/lot-records.tsx';
import { MovePanel } from '#source/client/parts/move-panel.tsx';
import { PendingPanel, PropertySummary } from '#source/client/parts/property-summary.tsx';
import { RecordReadingPanel } from '#source/client/parts/record-reading-panel.tsx';
import { ResultsPanel, ScenarioCasesPanel } from '#source/client/parts/results-panel.tsx';
import { ReviewsPanel } from '#source/client/parts/reviews-panel.tsx';
import { SaleTermsPanel } from '#source/client/parts/sale-terms-panel.tsx';
import { ScenarioForm } from '#source/client/parts/scenario-form.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import { SplitLayout } from '#source/client/parts/split-layout.tsx';
import { Tabs } from '#source/client/parts/tabs.tsx';
import { TasksPanel } from '#source/client/parts/tasks-panel.tsx';
import { VerdictPanel } from '#source/client/parts/verdict-panel.tsx';

const SKELETON_ROW_COUNT = 4;
const SKELETON_COLUMN_COUNT = 3;

enum LotTab {
  CHECK = 'check',
  DECIDE = 'decide',
}

const lotTabs = [
  { label: copy.tabDecide, value: LotTab.DECIDE },
  { label: copy.tabCheck, value: LotTab.CHECK },
] as const;

export function LotScreen(): ReactNode {
  const params = useParams();
  const opportunityId = params['opportunityId'] ?? '';
  const loaded = useLoadedView(async () => loadLot(opportunityId), opportunityId);
  const handleView = loaded.show;
  usePageTitle(loaded.view == null ? null : lotTitle(loaded.view.opportunity.lot));
  useCurrentGroup(loaded.view?.opportunity.groupId ?? null);
  return (
    <Loaded
      fallback={
        <ScreenSkeleton
          columnCount={SKELETON_COLUMN_COUNT}
          rowCount={SKELETON_ROW_COUNT}
          variant={SkeletonVariant.FORM}
        />
      }
      loaded={loaded}
    >
      {(view) => <LotContent onView={handleView} opportunityId={opportunityId} view={view} />}
    </Loaded>
  );
}

function LotContent(props: LotContentProps): ReactNode {
  const [tab, setTab] = useState<LotTab>(LotTab.DECIDE);
  const [isRecordingBid, setIsRecordingBid] = useState(false);
  const registerBid = (): void => {
    setTab(LotTab.DECIDE);
    setIsRecordingBid(true);
  };
  const check = (headingId: string): void => {
    setTab(LotTab.CHECK);
    requestAnimationFrame(() => {
      document
        .querySelector(`#${headingId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };
  return (
    <>
      <LotHeader onRegisterBid={registerBid} onView={props.onView} view={props.view} />
      <Tabs label={copy.lots} onChoose={setTab} tabs={lotTabs} value={tab} />
      {tab === LotTab.DECIDE ? (
        <SplitLayout
          main={
            <>
              <VerdictPanel analysis={props.view.analysis} />
              <DealRuler
                analysis={props.view.analysis}
                onView={props.onView}
                opportunityId={props.opportunityId}
              />
              <CeilingPanel view={props.view} />
              <DecisionPanel onView={props.onView} view={props.view} />
              <DealPanel onView={props.onView} view={props.view} />
              <TasksPanel view={props.view} />
              <BidsPanel
                isRecording={isRecordingBid}
                onRecordingChange={setIsRecordingBid}
                onView={props.onView}
                view={props.view}
              />
            </>
          }
          side={
            <>
              <PropertySummary view={props.view} />
              <PendingPanel onCheck={check} view={props.view} />
              <ScenarioCasesPanel analysis={props.view.analysis} />
              <ScenarioForm
                onView={props.onView}
                opportunityId={props.opportunityId}
                scenario={props.view.analysis.scenario}
              />
              <AfterAuctionPanel view={props.view} />
            </>
          }
          sideLabel={copy.tabDecide}
        />
      ) : (
        <SplitLayout
          main={
            <>
              <LotFacts onView={props.onView} view={props.view} />
              <DocumentsPanel onView={props.onView} view={props.view} />
              <RecordReadingPanel onView={props.onView} view={props.view} />
              <SaleTermsPanel onView={props.onView} view={props.view} />
              <DebtsPanel onView={props.onView} view={props.view} />
              <ChecklistPanel onView={props.onView} view={props.view} />
              <ReviewsPanel onView={props.onView} view={props.view} />
              <ComparablesPanel onView={props.onView} view={props.view} />
              <ResultsPanel analysis={props.view.analysis} />
              <CostSheet
                analysis={props.view.analysis}
                onView={props.onView}
                opportunityId={props.opportunityId}
              />
              <DealTermsPanel onView={props.onView} view={props.view} />
              <MovePanel onView={props.onView} view={props.view} />
            </>
          }
          side={
            <>
              <HistoryPanel view={props.view} />
              <LotActivityPanel view={props.view} />
            </>
          }
          sideLabel={copy.tabCheck}
        />
      )}
    </>
  );
}

type LotContentProps = {
  onView: (view: LotPageView) => void;
  opportunityId: string;
  view: LotPageView;
};
