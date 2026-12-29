import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useParams } from 'react-router';
import type { LotAnchor } from '#source/client/features/lot/lot-anchor';
import type { LotPageView } from '#source/contract/api';
import { loadLot } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { useCurrentGroup } from '#source/client/current-group';
import { SplitLayout } from '#source/client/design-system/split-layout';
import { Tabs } from '#source/client/design-system/tabs';
import {
  acceptedValue,
  addressSearch,
  openDialogRoutes,
  pageParameters,
  useAcceptedParameters,
} from '#source/client/dialog-routing';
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
import { useNavigate } from '#source/client/navigate';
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
const lotTabParameters = [acceptedValue(LOT_TAB_PARAMETER, LotTab.CHECK)] as const;

export function LotScreen(): ReactNode {
  const params = useParams();
  const opportunityId = params.opportunityId ?? '';
  const loaded = useLoadedView(() => loadLot(opportunityId), opportunityId);
  const handleView = loaded.show;
  usePageTitle(loaded.view == null ? null : lotTitle(loaded.view.opportunity.lot));
  useCurrentGroup(loaded.view?.opportunity.groupId ?? null);
  return (
    <LoadedScreen loaded={loaded}>
      {(view) => <LotContent onView={handleView} view={view} />}
    </LoadedScreen>
  );
}

function LotContent(props: LotContentProps): ReactNode {
  const { check, setTab, tab } = useLotTab();
  const [isRecordingBid, setIsRecordingBid] = useState(false);
  const registerBid = (): void => {
    setTab(LotTab.DECIDE);
    setIsRecordingBid(true);
  };
  return (
    <>
      <LotHeader onRegisterBid={registerBid} onView={props.onView} view={props.view} />
      <Tabs label={copy.lot.title} onChoose={setTab} tabs={lotTabs} value={tab} />
      <TabContent
        isRecording={isRecordingBid}
        onCheck={check}
        onRecordingChange={setIsRecordingBid}
        onView={props.onView}
        tab={tab}
        view={props.view}
      />
    </>
  );
}

function tabSearch(search: string, tab: LotTab): string {
  const parameters = pageParameters(search);
  switch (tab) {
    case LotTab.CHECK:
      parameters.set(LOT_TAB_PARAMETER, tab);
      break;
    case LotTab.DECIDE:
      parameters.delete(LOT_TAB_PARAMETER);
      break;
  }
  return addressSearch(parameters, openDialogRoutes(search));
}

function TabContent(props: TabContentProps): ReactNode {
  switch (props.tab) {
    case LotTab.CHECK:
      return <CheckContent onView={props.onView} view={props.view} />;
    case LotTab.DECIDE:
      return (
        <DecideContent
          isRecording={props.isRecording}
          onCheck={props.onCheck}
          onRecordingChange={props.onRecordingChange}
          onView={props.onView}
          view={props.view}
        />
      );
  }
}

function CheckContent(props: LotContentProps): ReactNode {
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
          <CostSheet onView={props.onView} view={props.view} />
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
}

function DecideContent(props: DecideContentProps): ReactNode {
  return (
    <SplitLayout
      main={
        <>
          <VerdictPanel analysis={props.view.analysis} />
          <DealRuler onView={props.onView} view={props.view} />
          <CeilingPanel view={props.view} />
          <DecisionPanel onView={props.onView} view={props.view} />
          <DealPanel onView={props.onView} view={props.view} />
          <TasksPanel view={props.view} />
          <BidsPanel
            isRecording={props.isRecording}
            onRecordingChange={props.onRecordingChange}
            onView={props.onView}
            view={props.view}
          />
        </>
      }
      side={
        <>
          <PropertySummary view={props.view} />
          <PendingPanel onCheck={props.onCheck} view={props.view} />
          <ScenarioCasesPanel analysis={props.view.analysis} />
          <ScenarioForm onView={props.onView} view={props.view} />
          <AfterAuctionPanel view={props.view} />
        </>
      }
      sideLabel={copy.lot.tabDecide}
    />
  );
}

function useLotTab(): LotTabState {
  const location = useLocation();
  const navigate = useNavigate();
  useAcceptedParameters(lotTabParameters);
  const tab =
    enumValue(
      Object.values(LotTab),
      new URLSearchParams(location.search).get(LOT_TAB_PARAMETER) ?? '',
    ) ?? LotTab.DECIDE;
  const setTab = (next: LotTab): void => {
    navigate(
      {
        hash: location.hash,
        pathname: location.pathname,
        search: tabSearch(location.search, next),
      },
      { replace: true },
    );
  };
  const awaitedAnchor = useRef<LotAnchor | null>(null);
  const check = (anchor: LotAnchor): void => {
    awaitedAnchor.current = anchor;
    setTab(LotTab.CHECK);
  };
  useEffect(() => {
    if (awaitedAnchor.current == null || tab !== LotTab.CHECK) {
      return;
    }
    document
      .querySelector(`#${awaitedAnchor.current}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    awaitedAnchor.current = null;
  }, [tab]);
  return { check, setTab, tab };
}

type DecideContentProps = {
  isRecording: boolean;
  onCheck: (anchor: LotAnchor) => void;
  onRecordingChange: (isRecording: boolean) => void;
  onView: (view: LotPageView) => void;
  view: LotPageView;
};

type LotContentProps = { onView: (view: LotPageView) => void; view: LotPageView };

type LotTabState = {
  check: (anchor: LotAnchor) => void;
  setTab: (tab: LotTab) => void;
  tab: LotTab;
};

type TabContentProps = {
  isRecording: boolean;
  onCheck: (anchor: LotAnchor) => void;
  onRecordingChange: (isRecording: boolean) => void;
  onView: (view: LotPageView) => void;
  tab: LotTab;
  view: LotPageView;
};
