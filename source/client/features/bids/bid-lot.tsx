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
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout.tsx';
import { Thumbnail } from '#source/client/design-system/thumbnail.tsx';
import { Text, TextSize, TextTone, TextWeight } from '#source/client/design-system/typography.tsx';
import { formatCalendarDate, formatMoney } from '#source/client/format.ts';
import { lotTitle } from '#source/client/lot-summary.ts';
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
    <>
      <CoverLink href={lotPath(opportunity.id)} label={opportunity.lot.address} />
      <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM}>
        <Thumbnail
          alt={`${copy.lotPhoto} ${lotTitle(opportunity.lot)}`}
          source={opportunity.lot.photoLink}
        />
        <Stack gap={Space.XXSMALL}>
          <Text isSingleLine size={TextSize.TINY} tone={TextTone.SOFT}>
            {lotNumberText(opportunity.lot.sourceIdentifier)}
          </Text>
          <Text size={TextSize.BODY} tone={TextTone.DEFAULT} weight={TextWeight.SEMIBOLD}>
            {opportunity.lot.address}
          </Text>
          {terms.length === 0 ? null : (
            <Text size={TextSize.TINY} tone={TextTone.SOFT}>
              {terms}
            </Text>
          )}
          <Text size={TextSize.TINY} tone={TextTone.SOFT}>
            {registeredText(formatCalendarDate(calendarDateOf(bid.createdAt)))}
          </Text>
          {isAboveCeiling(bid.amountInCents, bid.ceilingInCents) ? (
            <Text size={TextSize.CAPTION} tone={TextTone.DANGER} weight={TextWeight.SEMIBOLD}>
              {copy.bidAboveCeiling}
            </Text>
          ) : null}
        </Stack>
      </Stack>
    </>
  );
}

type BidRowProps = {
  item: GroupBid;
};
