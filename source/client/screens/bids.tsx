import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import type { BidsView } from '#source/contract/api.ts';
import type { GroupBid } from '#source/contract/shared.ts';
import { loadBids } from '#source/client/api/groups.ts';
import { bidStatusLabel, copy } from '#source/client/copy.ts';
import { formatMoney } from '#source/client/format.ts';
import { contentKey } from '#source/client/keys.ts';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { Loaded } from '#source/client/parts/loaded.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import { lotPath } from '#source/client/paths.ts';
import { isAboveCeiling } from '#source/domain/bid.ts';

const SKELETON_ROW_COUNT = 5;
const SKELETON_COLUMN_COUNT = 6;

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
      {(view) => <BidsContent view={view} />}
    </Loaded>
  );
}

function BidsContent(props: BidsContentProps): ReactNode {
  return (
    <>
      <h1>{copy.bids}</h1>
      {props.view.bids.length > 0 ? (
        <table className="sheet">
          <thead>
            <tr>
              <th scope="col">{copy.lotPage}</th>
              <th className="number" scope="col">
                {copy.bidAmount}
              </th>
              <th scope="col">{copy.bidStatus}</th>
              <th scope="col">{copy.bidder}</th>
              <th className="number" scope="col">
                {copy.myShare}
              </th>
              <th className="number" scope="col">
                {copy.ceiling}
              </th>
              <th className="number" scope="col">
                {copy.profit}
              </th>
            </tr>
          </thead>
          <tbody>
            {props.view.bids.map((item) => (
              <BidRow key={contentKey(item)} item={item} />
            ))}
          </tbody>
        </table>
      ) : (
        <p className="empty">{copy.emptyBids}</p>
      )}
    </>
  );
}

function BidRow(props: BidRowProps): ReactNode {
  return (
    <tr>
      <th scope="row">
        <a href={lotPath(props.item.opportunity.id)}>{props.item.opportunity.lot.address}</a>
      </th>
      <td className="number" data-label={copy.bidAmount}>
        {formatMoney(props.item.bid.amountInCents)}
      </td>
      <td data-label={copy.bidStatus}>
        {bidStatusLabel(props.item.bid.status)}
        {isAboveCeiling(props.item.bid.amountInCents, props.item.bid.ceilingInCents) ? (
          <>
            {' '}
            <span className="badge">{copy.bidAboveCeiling}</span>
          </>
        ) : null}
      </td>
      <td data-label={copy.bidder}>{props.item.bidderName ?? copy.bidderPending}</td>
      <td className="number" data-label={copy.myShare}>
        {myShareText(props.item)}
      </td>
      <td className="number" data-label={copy.ceiling}>
        {formatMoney(props.item.bid.ceilingInCents)}
      </td>
      <td className="number" data-label={copy.profit}>
        {formatMoney(props.item.bid.profitInCents)}
      </td>
    </tr>
  );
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
  view: BidsView;
};
