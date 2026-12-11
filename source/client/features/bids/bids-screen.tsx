import type { ReactNode } from 'react';
import { useState } from 'react';
import { useParams } from 'react-router';
import type { DataColumn } from '#source/client/design-system/data-view';
import type { BidsView } from '#source/contract/api';
import type { GroupBid } from '#source/contract/shared';
import { loadBids } from '#source/client/api/groups';
import { bidStatusLabel, bidsSummaryText, copy } from '#source/client/copy';
import { Badge } from '#source/client/design-system/badge';
import { DataView, DataViewLook } from '#source/client/design-system/data-view';
import { EmptyState, EmptyTone } from '#source/client/design-system/empty-state';
import { HowPanel } from '#source/client/design-system/how-panel';
import { HammerIcon } from '#source/client/design-system/icon';
import { PageHeader } from '#source/client/design-system/page-header';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton';
import {
  ListView,
  saveListView,
  storedListView,
  useSmallScreen,
} from '#source/client/design-system/view-preference';
import { ViewToggle } from '#source/client/design-system/view-toggle';
import { BidCards } from '#source/client/features/bids/bid-cards';
import { BidLot } from '#source/client/features/bids/bid-lot';
import { BidRowActions } from '#source/client/features/bids/bid-row-actions';
import { bidTone, myShareText } from '#source/client/features/bids/bid-text';
import { Loaded } from '#source/client/features/common/loaded';
import { formatMoney, moneyOrDash } from '#source/client/format';
import { useLoadedView } from '#source/client/loaded-view';
import { usePageTitle } from '#source/client/page-title';
import { isAboveCeiling } from '#source/domain/bid';

const BIDS_SCREEN = 'bids';
const SKELETON_ROW_COUNT = 5;
const SKELETON_COLUMN_COUNT = 6;
function bidColumns(onChanged: () => void): readonly DataColumn<GroupBid>[] {
  return [
    { label: copy.lotPage, value: (item) => <BidLot item={item} /> },
    {
      isNumeric: true,
      label: copy.groupValue,
      value: (item) => formatMoney(item.bid.amountInCents),
    },
    { isNumeric: true, label: copy.myShare, value: (item) => myShareText(item) },
    { label: copy.bidder, value: (item) => item.bidderName ?? copy.bidderPending },
    { isNumeric: true, label: copy.ceiling, value: (item) => moneyOrDash(item.bid.ceilingInCents) },
    { isNumeric: true, label: copy.profit, value: (item) => moneyOrDash(item.bid.profitInCents) },
    {
      label: copy.bidStatus,
      value: (item) => (
        <Badge tone={bidTone(item.bid.status)}>{bidStatusLabel(item.bid.status)}</Badge>
      ),
    },
    {
      isAction: true,
      label: copy.bidActions,
      value: (item) => <BidRowActions item={item} onChanged={onChanged} />,
    },
  ];
}

export function BidsScreen(): ReactNode {
  const params = useParams();
  const groupId = params['groupId'] ?? '';
  const loaded = useLoadedView(async () => loadBids(groupId), groupId);
  usePageTitle(copy.bids);
  return (
    <Loaded
      fallback={
        <ScreenSkeleton
          columnCount={SKELETON_COLUMN_COUNT}
          rowCount={SKELETON_ROW_COUNT}
          variant={SkeletonVariant.TABLE}
        />
      }
      loaded={loaded}
    >
      {(view) => <BidsContent onChanged={() => loaded.reload()} view={view} />}
    </Loaded>
  );
}

function BidList(props: BidListProps): ReactNode {
  if (props.bids.length === 0) {
    return <EmptyState icon={HammerIcon} title={copy.emptyBids} tone={EmptyTone.QUIET} />;
  }
  switch (props.view) {
    case ListView.CARDS:
      return <BidCards bids={props.bids} onChanged={props.onChanged} />;
    case ListView.TABLE:
      return (
        <DataView
          columns={bidColumns(props.onChanged)}
          isTableOnly
          look={DataViewLook.FRAMED}
          name="bids"
          rowKey={(item) => item.bid.id}
          rows={props.bids}
        />
      );
  }
}

function BidsContent(props: BidsContentProps): ReactNode {
  const { bids } = props.view;
  const [listView, setListView] = useState(storedListView(BIDS_SCREEN));
  const chooseView = (chosen: ListView): void => {
    setListView(chosen);
    saveListView(BIDS_SCREEN, chosen);
  };
  const isSmallScreen = useSmallScreen();
  const shownView: ListView = isSmallScreen ? ListView.CARDS : listView;
  const aboveCount = bids.filter((item) =>
    isAboveCeiling(item.bid.amountInCents, item.bid.ceilingInCents),
  ).length;
  return (
    <>
      <PageHeader
        actions={
          isSmallScreen || bids.length === 0 ? null : (
            <ViewToggle onChoose={chooseView} view={listView} />
          )
        }
        subtitle={bidsSummaryText(bids.length, aboveCount)}
        title={copy.bids}
      />
      <BidList bids={bids} onChanged={props.onChanged} view={shownView} />
      <HowPanel
        points={[copy.bidsHowNever, copy.bidsHowOutbid, copy.bidsHowSnapshot]}
        title={copy.bidsHowTitle}
      />
    </>
  );
}

type BidListProps = {
  bids: readonly GroupBid[];
  onChanged: () => void;
  view: ListView;
};

type BidsContentProps = {
  onChanged: () => void;
  view: BidsView;
};
