import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import type { DataColumn } from '#source/client/design-system/data-view';
import type { BidsView } from '#source/contract/api';
import type { GroupBid } from '#source/contract/shared';
import { loadBids } from '#source/client/api/groups';
import { bidStatusLabel, bidsSummaryText, copy } from '#source/client/copy';
import { Badge, BadgeTone } from '#source/client/design-system/badge';
import { DataView } from '#source/client/design-system/data-view';
import { EmptyState, EmptyTone } from '#source/client/design-system/empty-state';
import { HowPanel } from '#source/client/design-system/how-panel';
import { IconKind } from '#source/client/design-system/icon';
import { PageHeader } from '#source/client/design-system/page-header';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton';
import { BidLot } from '#source/client/features/bids/bid-lot';
import { BidRowActions } from '#source/client/features/bids/bid-row-actions';
import { Loaded } from '#source/client/features/common/loaded';
import { formatMoney, moneyOrDash } from '#source/client/format';
import { useLoadedView } from '#source/client/loaded-view';
import { usePageTitle } from '#source/client/page-title';
import { BidStatus, isAboveCeiling } from '#source/domain/bid';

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

function BidsContent(props: BidsContentProps): ReactNode {
  const { bids } = props.view;
  const aboveCount = bids.filter((item) =>
    isAboveCeiling(item.bid.amountInCents, item.bid.ceilingInCents),
  ).length;
  return (
    <>
      <PageHeader subtitle={bidsSummaryText(bids.length, aboveCount)} title={copy.bids} />
      {bids.length > 0 ? (
        <Panel isTitleHidden look={PanelStyle.PLAIN} title={copy.bids}>
          <DataView
            columns={bidColumns(props.onChanged)}
            name="bids"
            rowKey={(item) => item.bid.id}
            rows={bids}
          />
        </Panel>
      ) : (
        <EmptyState icon={IconKind.HAMMER} title={copy.emptyBids} tone={EmptyTone.QUIET} />
      )}
      <HowPanel
        points={[copy.bidsHowNever, copy.bidsHowOutbid, copy.bidsHowSnapshot]}
        title={copy.bidsHowTitle}
      />
    </>
  );
}

function bidTone(status: BidStatus): BadgeTone {
  switch (status) {
    case BidStatus.LOST:
    case BidStatus.OUTBID:
    case BidStatus.WITHDRAWN:
      return BadgeTone.DANGER;
    case BidStatus.PLANNED:
      return BadgeTone.WARNING;
    case BidStatus.PLACED:
    case BidStatus.WON:
      return BadgeTone.SUCCESS;
  }
}

function myShareText(item: GroupBid): string {
  if (!item.isInDeal) {
    return copy.outsideDeal;
  }
  return item.myShareInCents == null ? copy.calculationPending : formatMoney(item.myShareInCents);
}

type BidsContentProps = {
  onChanged: () => void;
  view: BidsView;
};
