import type { JSX } from '@solidjs/web';
import { useParams } from '@solidjs/router';
import { createMemo, For, Show } from 'solid-js';
import type { GroupBid } from '#source/contract/shared.ts';
import { loadBids } from '#source/client/api/groups.ts';
import { bidStatusLabel, copy } from '#source/client/copy.ts';
import { formatMoney } from '#source/client/format.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { lotPath } from '#source/client/paths.ts';
import { isAboveCeiling } from '#source/domain/bid.ts';

export function BidsScreen(): JSX.Element {
  const params = useParams();
  const view = createMemo(async () => loadBids(params['groupId'] ?? ''));
  usePageTitle(() => copy.bids);
  return (
    <>
      <h1>{copy.bids}</h1>
      <Show fallback={<p class="empty">{copy.emptyBids}</p>} when={view().bids.length > 0}>
        <table class="sheet">
          <thead>
            <tr>
              <th scope="col">{copy.lotPage}</th>
              <th class="number" scope="col">
                {copy.bidAmount}
              </th>
              <th scope="col">{copy.bidStatus}</th>
              <th scope="col">{copy.bidder}</th>
              <th class="number" scope="col">
                {copy.myShare}
              </th>
              <th class="number" scope="col">
                {copy.ceiling}
              </th>
              <th class="number" scope="col">
                {copy.profit}
              </th>
            </tr>
          </thead>
          <tbody>
            <For each={view().bids}>{(item) => <BidRow item={item} />}</For>
          </tbody>
        </table>
      </Show>
    </>
  );
}

function BidRow(props: BidRowProps): JSX.Element {
  return (
    <tr>
      <th scope="row">
        <a href={lotPath(props.item.opportunity.id)}>{props.item.opportunity.lot.address}</a>
      </th>
      <td class="number" data-label={copy.bidAmount}>
        {formatMoney(props.item.bid.amountInCents)}
      </td>
      <td data-label={copy.bidStatus}>
        {bidStatusLabel(props.item.bid.status)}
        <Show when={isAboveCeiling(props.item.bid.amountInCents, props.item.bid.ceilingInCents)}>
          {' '}
          <span class="badge">{copy.bidAboveCeiling}</span>
        </Show>
      </td>
      <td data-label={copy.bidder}>{props.item.bidderName ?? copy.bidderPending}</td>
      <td class="number" data-label={copy.myShare}>
        {myShareText(props.item)}
      </td>
      <td class="number" data-label={copy.ceiling}>
        {formatMoney(props.item.bid.ceilingInCents)}
      </td>
      <td class="number" data-label={copy.profit}>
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
