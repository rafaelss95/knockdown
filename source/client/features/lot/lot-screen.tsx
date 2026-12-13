import type { ReactNode } from 'react';
import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import type { LotAnchor } from '#source/client/features/lot/lot-anchor';
import type { LotPageView } from '#source/contract/api';
import { loadLot } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { useCurrentGroup } from '#source/client/current-group';
import { SplitLayout } from '#source/client/design-system/split-layout';
import { Tabs } from '#source/client/design-system/tabs';
import { useAcceptedParameters } from '#source/client/dialog-routing';
import { enumValue } from '#source/client/enums';
import { LoadedScreen } from '#source/client/features/common/loaded';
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
import { LOT_TAB_PARAMETER } from '#source/contract/app-addresses';

enum LotTab {
  CHECK = 'check',
  DECIDE = 'decide',
}

const lotTabs = [
  { label: copy.lot.tabDecide, value: LotTab.DECIDE },
  { label: copy.lot.tabCheck, value: LotTab.CHECK },
] as const;
const lotTabParameters = [LOT_TAB_PARAMETER] as const;

export function LotScreen(): ReactNode {
  const params = useParams();
  const opportunityId = params.opportunityId ?? '';
  const loaded = useLoadedView(async () => loadLot(opportunityId), opportunityId);
  const handleView = loaded.show;
  usePageTitle(loaded.view == null ? null : lotTitle(loaded.view.opportunity.lot));
  useCurrentGroup(loaded.view?.opportunity.groupId ?? null);
  return (
    <LoadedScreen loaded={loaded}>
      {(view) => <LotContent onView={handleView} opportunityId={opportunityId} view={view} />}
    </LoadedScreen>
  );
}

function LotContent(props: LotContentProps): ReactNode {
  const location = useLocation();
  const navigate = useNavigate();
  useAcceptedParameters(lotTabParameters);
  const tab =
    enumValue(
      Object.values(LotTab),
      new URLSearchParams(location.search).get(LOT_TAB_PARAMETER) ?? '',
    ) ?? LotTab.DECIDE;
  const setTab = (next: LotTab): void => {
    void navigate(
      {
        hash: location.hash,
        pathname: location.pathname,
        search: tabSearch(location.search, next),
      },
      { replace: true },
    );
  };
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
            sideLabel={copy.lot.tabCheck}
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
            sideLabel={copy.lot.tabDecide}
          />
        );
    }
  };
  return (
    <>
      <LotHeader onRegisterBid={registerBid} onView={props.onView} view={props.view} />
      <Tabs label={copy.lot.title} onChoose={setTab} tabs={lotTabs} value={tab} />
      {content()}
    </>
  );
}

function tabSearch(search: string, tab: LotTab): string {
  const parameters = new URLSearchParams(search);
  switch (tab) {
    case LotTab.CHECK:
      parameters.set(LOT_TAB_PARAMETER, tab);
      break;
    case LotTab.DECIDE:
      parameters.delete(LOT_TAB_PARAMETER);
      break;
  }
  const text = parameters.toString();
  return text.length === 0 ? '' : `?${text}`;
}

type LotContentProps = {
  onView: (view: LotPageView) => void;
  opportunityId: string;
  view: LotPageView;
};
