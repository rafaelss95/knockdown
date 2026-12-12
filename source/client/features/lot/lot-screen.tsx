import type { ReactNode } from 'react';
import { useState } from 'react';
import { useParams } from 'react-router';
import type { LotAnchor } from '#source/client/features/lot/lot-anchor';
import type { LotPageView } from '#source/contract/api';
import { loadLot } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { useCurrentGroup } from '#source/client/current-group';
import {
  ScreenSkeleton,
  SkeletonSection,
  SkeletonVariant,
} from '#source/client/design-system/skeleton';
import { SplitLayout } from '#source/client/design-system/split-layout';
import { Tabs } from '#source/client/design-system/tabs';
import { Loaded } from '#source/client/features/common/loaded';
import { AfterAuctionPanel } from '#source/client/features/lot/after-auction-panel';
import { BidsPanel } from '#source/client/features/lot/bids-panel';
import { CeilingPanel } from '#source/client/features/lot/ceiling-panel';
import { ChecklistPanel } from '#source/client/features/lot/checklist-panel';
import { ComparablesPanel } from '#source/client/features/lot/comparables-panel';
import { CostSheet } from '#source/client/features/lot/cost-sheet';
import { DealPanel } from '#source/client/features/lot/deal-panel';
import { DealRuler } from '#source/client/features/lot/deal-ruler';
import { DealTermsPanel } from '#source/client/features/lot/deal-terms-panel';
import { DebtsPanel } from '#source/client/features/lot/debts-panel';
import { DecisionPanel } from '#source/client/features/lot/decision-panel';
import { DocumentsPanel } from '#source/client/features/lot/documents-panel';
import { LotFacts } from '#source/client/features/lot/lot-facts';
import { LotHeader } from '#source/client/features/lot/lot-header';
import { LotPhotos } from '#source/client/features/lot/lot-photos';
import { HistoryPanel, LotActivityPanel } from '#source/client/features/lot/lot-records';
import { MovePanel } from '#source/client/features/lot/move-panel';
import { PendingPanel, PropertySummary } from '#source/client/features/lot/property-summary';
import { RecordReadingPanel } from '#source/client/features/lot/record-reading-panel';
import { ResultsPanel, ScenarioCasesPanel } from '#source/client/features/lot/results-panel';
import { ReviewsPanel } from '#source/client/features/lot/reviews-panel';
import { SaleTermsPanel } from '#source/client/features/lot/sale-terms-panel';
import { ScenarioForm } from '#source/client/features/lot/scenario-form';
import { TasksPanel } from '#source/client/features/lot/tasks-panel';
import { VerdictPanel } from '#source/client/features/lot/verdict-panel';
import { useLoadedView } from '#source/client/loaded-view';
import { lotTitle } from '#source/client/lot-summary';
import { usePageTitle } from '#source/client/page-title';

const SKELETON_ROW_COUNT = 4;
const SKELETON_COLUMN_COUNT = 3;
const lotSkeletonSections = [SkeletonSection.TABS] as const;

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
  const opportunityId = params.opportunityId ?? '';
  const loaded = useLoadedView(async () => loadLot(opportunityId), opportunityId);
  const handleView = loaded.show;
  usePageTitle(loaded.view == null ? null : lotTitle(loaded.view.opportunity.lot));
  useCurrentGroup(loaded.view?.opportunity.groupId ?? null);
  return (
    <Loaded
      fallback={
        <ScreenSkeleton
          columnCount={SKELETON_COLUMN_COUNT}
          hasActions
          hasBreadcrumb
          hasDetails
          hasSubtitle={false}
          rowCount={SKELETON_ROW_COUNT}
          sections={lotSkeletonSections}
          variant={SkeletonVariant.COLUMNS}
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
  const check = (anchor: LotAnchor): void => {
    setTab(LotTab.CHECK);
    requestAnimationFrame(() => {
      document.querySelector(`#${anchor}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };
  const content = (): ReactNode => {
    switch (tab) {
      case LotTab.CHECK:
        return (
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
        );
      case LotTab.DECIDE:
        return (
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
                <LotPhotos view={props.view} />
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
        );
    }
  };
  return (
    <>
      <LotHeader onRegisterBid={registerBid} onView={props.onView} view={props.view} />
      <Tabs label={copy.lots} onChoose={setTab} tabs={lotTabs} value={tab} />
      {content()}
    </>
  );
}

type LotContentProps = {
  onView: (view: LotPageView) => void;
  opportunityId: string;
  view: LotPageView;
};
