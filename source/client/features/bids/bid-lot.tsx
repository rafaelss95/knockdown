import type { ReactNode } from 'react';
import type { GroupBid } from '#source/contract/shared.ts';
import {
  copy,
  lotNumberText,
  paymentMethodLabel,
  registeredText,
  stageLabel,
} from '#source/client/copy.ts';
import { CoverLink } from '#source/client/design-system/cover-link.tsx';
import { LotThumb } from '#source/client/features/lots/lot-list.tsx';
import { formatCalendarDate, formatMoney } from '#source/client/format.ts';
import { lotPath } from '#source/client/paths.ts';
import { isAboveCeiling } from '#source/domain/bid.ts';
import { calendarDateOf } from '#source/domain/calendar.ts';

export function BidLot(props: BidRowProps): ReactNode {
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

type BidRowProps = {
  item: GroupBid;
};
