import type { ReactNode } from 'react';
import { useState } from 'react';
import { useParams } from 'react-router';
import type { DataColumn } from '#source/client/design-system/data-view';
import type { BidsView } from '#source/contract/api';
import type { GroupBid } from '#source/contract/shared';
import { loadBids } from '#source/client/api/groups';
import { copy } from '#source/client/copy';
import { Badge } from '#source/client/design-system/badge';
import { DataView, DataViewLook } from '#source/client/design-system/data-view';
import { EmptyState } from '#source/client/design-system/empty-state';
import { HowPanel } from '#source/client/design-system/how-panel';
import { HammerIcon } from '#source/client/design-system/icon';
import { PageHeader } from '#source/client/design-system/page-header';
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
import { ListScreen } from '#source/client/features/common/list-screen';
import { LoadedScreen } from '#source/client/features/common/loaded';
import { formatMoney, moneyOrDash } from '#source/client/format';
import { useLoadedView } from '#source/client/loaded-view';
import { usePageTitle } from '#source/client/page-title';
import { bidProgressStatusLabel } from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { bidsSummaryText } from '#source/client/texts/sentences';

function bidColumns(onChanged: () => void): readonly DataColumn<GroupBid>[] {
  return [
    { label: copy.lot.name, value: (item) => <BidLot item={item} /> },
    {
      isNumeric: true,
      label: copy.group.value,
      value: (item) => formatMoney(item.bid.amountInCents),
    },
    { isNumeric: true, label: screenCopy.deal.myShare, value: (item) => myShareText(item) },
    { label: copy.bid.bidder, value: (item) => item.bidderName ?? copy.bid.bidderPending },
    {
      isNumeric: true,
      label: screenCopy.verdict.ceiling,
      value: (item) => moneyOrDash(item.bid.ceilingInCents),
    },
    {
      isNumeric: true,
      label: screenCopy.verdict.profit,
      value: (item) => moneyOrDash(item.bid.profitInCents),
    },
    {
      label: copy.bid.progressStatus,
      value: (item) => (
        <Badge tone={bidTone(item.bid.progressStatus)}>
          {bidProgressStatusLabel(item.bid.progressStatus)}
        </Badge>
      ),
    },
    {
      isAction: true,
      label: copy.bid.actions,
      value: (item) => <BidRowActions item={item} onChanged={onChanged} />,
    },
  ];
}

export function BidsScreen(): ReactNode {
  const params = useParams();
  const groupId = params.groupId ?? '';
  const loaded = useLoadedView(async () => loadBids(groupId), groupId);
  usePageTitle(copy.bid.title);
  return (
    <LoadedScreen loaded={loaded}>
      {(view) => (
        <BidsContent
          onChanged={() => {
            loaded.reload();
          }}
          view={view}
        />
      )}
    </LoadedScreen>
  );
}

function BidList(props: BidListProps): ReactNode {
  if (props.bids.length === 0) {
    return <EmptyState icon={HammerIcon} title={copy.bid.empty} />;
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
  const [listView, setListView] = useState(storedListView(ListScreen.BIDS));
  const chooseView = (chosen: ListView): void => {
    setListView(chosen);
    saveListView(ListScreen.BIDS, chosen);
  };
  const isSmallScreen = useSmallScreen();
  const shownView: ListView = isSmallScreen ? ListView.CARDS : listView;
  const aboveCount = bids.filter((item) => item.bid.isAboveCeiling).length;
  return (
    <>
      <PageHeader
        actions={
          isSmallScreen || bids.length === 0 ? null : (
            <ViewToggle onChoose={chooseView} view={listView} />
          )
        }
        subtitle={bidsSummaryText(bids.length, aboveCount)}
        title={copy.bid.title}
      />
      <BidList bids={bids} onChanged={props.onChanged} view={shownView} />
      <HowPanel
        points={[copy.bid.howNever, copy.bid.howOutbid, copy.bid.howSnapshot]}
        title={copy.bid.howTitle}
      />
    </>
  );
}

type BidListProps = { bids: readonly GroupBid[]; onChanged: () => void; view: ListView };

type BidsContentProps = { onChanged: () => void; view: BidsView };
