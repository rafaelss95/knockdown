import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import type { DataColumn } from '#source/client/parts/data-table.tsx';
import type { BidsView } from '#source/contract/api.ts';
import type { GroupBid } from '#source/contract/shared.ts';
import { loadBids } from '#source/client/api/groups.ts';
import {
  bidStatusLabel,
  bidsSummaryText,
  copy,
  lotNumberText,
  paymentMethodLabel,
  registeredText,
  stageLabel,
} from '#source/client/copy.ts';
import { formatCalendarDate, formatMoney, moneyOrDash } from '#source/client/format.ts';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { Badge, BadgeTone } from '#source/client/parts/badge.tsx';
import { BidRowActions } from '#source/client/parts/bid-row-actions.tsx';
import { CoverLink } from '#source/client/parts/cover-link.tsx';
import { DataTable } from '#source/client/parts/data-table.tsx';
import { EmptyState, EmptyTone } from '#source/client/parts/empty-state.tsx';
import { IconKind } from '#source/client/parts/icon.tsx';
import { Loaded } from '#source/client/parts/loaded.tsx';
import { LotThumb } from '#source/client/parts/lot-list.tsx';
import { PageHeader } from '#source/client/parts/page-header.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import { lotPath } from '#source/client/paths.ts';
import { BidStatus, isAboveCeiling } from '#source/domain/bid.ts';
import { calendarDateOf } from '#source/domain/calendar.ts';

const SKELETON_ROW_COUNT = 5;
const SKELETON_COLUMN_COUNT = 6;
function bidColumns(onChanged: () => void): readonly DataColumn<GroupBid>[] {
  return [
    { label: copy.lotPage, value: (item) => <BidLot item={item} /> },
    {
      isNumber: true,
      label: copy.groupValue,
      value: (item) => formatMoney(item.bid.amountInCents),
    },
    { isNumber: true, label: copy.myShare, value: (item) => myShareText(item) },
    { label: copy.bidder, value: (item) => item.bidderName ?? copy.bidderPending },
    { isNumber: true, label: copy.ceiling, value: (item) => moneyOrDash(item.bid.ceilingInCents) },
    { isNumber: true, label: copy.profit, value: (item) => moneyOrDash(item.bid.profitInCents) },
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
        <section className="panel">
          <DataTable
            columns={bidColumns(props.onChanged)}
            name="bids"
            rowKey={(item) => item.bid.id}
            rows={bids}
          />
        </section>
      ) : (
        <EmptyState icon={IconKind.HAMMER} title={copy.emptyBids} tone={EmptyTone.QUIET} />
      )}
      <section aria-labelledby="bids-how-title" className="panel">
        <h2 id="bids-how-title">{copy.bidsHowTitle}</h2>
        <ul className="how-list">
          <li>{copy.bidsHowNever}</li>
          <li>{copy.bidsHowOutbid}</li>
          <li>{copy.bidsHowSnapshot}</li>
        </ul>
      </section>
    </>
  );
}

function BidLot(props: BidRowProps): ReactNode {
  const { bid, opportunity } = props.item;
  const terms = [
    bid.stageNumber == null ? '' : stageLabel(bid.stageNumber),
    bid.depositInCents == null ? '' : `${copy.deposit} ${formatMoney(bid.depositInCents)}`,
    bid.paymentMethod == null ? '' : paymentMethodLabel(bid.paymentMethod),
  ]
    .filter((part) => part.length > 0)
    .join(' · ');
  return (
    <span className="bid-identity">
      <CoverLink href={lotPath(opportunity.id)} label={opportunity.lot.address} />
      <LotThumb lot={opportunity.lot} />
      <span className="bid-lot">
        <span className="lot-number">{lotNumberText(opportunity.lot.sourceIdentifier)}</span>
        <span className="bid-lot-title">{opportunity.lot.address}</span>
        {terms.length === 0 ? null : <span className="panel-note">{terms}</span>}
        <span className="panel-note">
          {registeredText(formatCalendarDate(calendarDateOf(bid.createdAt)))}
        </span>
        {isAboveCeiling(bid.amountInCents, bid.ceilingInCents) ? (
          <span className="bid-alert">{copy.bidAboveCeiling}</span>
        ) : null}
      </span>
    </span>
  );
}

function bidTone(status: BidStatus): BadgeTone {
  switch (status) {
    case BidStatus.LOST:
    case BidStatus.OUTBID:
    case BidStatus.WITHDRAWN:
      return BadgeTone.LOSS;
    case BidStatus.PLANNED:
      return BadgeTone.WARNING;
    case BidStatus.PLACED:
    case BidStatus.WON:
      return BadgeTone.PROFIT;
  }
}

function myShareText(item: GroupBid): string {
  if (!item.isInDeal) {
    return copy.outsideDeal;
  }
  return item.myShareInCents == null ? copy.calculationPending : formatMoney(item.myShareInCents);
}

type BidRowProps = {
  item: GroupBid;
};

type BidsContentProps = {
  onChanged: () => void;
  view: BidsView;
};
