import type { ReactNode } from 'react';
import type { GroupBid } from '#source/contract/shared';
import { firstPhotoPath } from '#source/client/api/lots';
import {
  copy,
  lotNumberText,
  paymentMethodLabel,
  registeredText,
  stageLabel,
} from '#source/client/copy';
import { CoverLink } from '#source/client/design-system/cover-link';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout';
import { Thumbnail } from '#source/client/design-system/thumbnail';
import { Text, TextSize, TextTone, TextWeight } from '#source/client/design-system/typography';
import { formatCalendarDate, formatMoney } from '#source/client/format';
import { lotTitle } from '#source/client/lot-summary';
import { lotPath } from '#source/client/paths';
import { isAboveCeiling } from '#source/domain/bid';
import { calendarDateOf } from '#source/domain/calendar';

export function bidTermsText(bid: GroupBid['bid']): string {
  return [
    bid.stageNumber == null ? '' : stageLabel(bid.stageNumber),
    bid.depositInCents == null ? '' : `${copy.deposit} ${formatMoney(bid.depositInCents)}`,
    bid.paymentMethod == null ? '' : paymentMethodLabel(bid.paymentMethod),
  ]
    .filter((part) => part.length > 0)
    .join(' · ');
}

export function BidLot(props: BidRowProps): ReactNode {
  const { bid, opportunity } = props.item;
  const terms = bidTermsText(bid);
  return (
    <>
      <CoverLink href={lotPath(opportunity.id)} label={opportunity.lot.address} />
      <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM}>
        <Thumbnail
          alt={`${copy.lotPhoto} ${lotTitle(opportunity.lot)}`}
          source={firstPhotoPath(opportunity)}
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
