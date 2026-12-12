import type { ReactNode } from 'react';
import type { GroupBid } from '#source/contract/shared';
import { copy } from '#source/client/copy';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout';
import { StretchedLink } from '#source/client/design-system/stretched-link';
import { Thumbnail } from '#source/client/design-system/thumbnail';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Text, TextSize, TextWeight } from '#source/client/design-system/typography';
import { formatCalendarDate, formatMoney } from '#source/client/format';
import { lotTitle } from '#source/client/lot-summary';
import { lotPath } from '#source/client/paths';
import { paymentMethodLabel, stageLabel } from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { lotNumberText, registeredText } from '#source/client/texts/sentences';

export function bidTermsText(bid: GroupBid['bid']): string {
  return [
    bid.stageNumber == null ? '' : stageLabel(bid.stageNumber),
    bid.depositInCents == null ? '' : `${copy.bid.deposit} ${formatMoney(bid.depositInCents)}`,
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
      <StretchedLink href={lotPath(opportunity.id)} label={opportunity.lot.address} />
      <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM}>
        <Thumbnail
          alt={`${screenCopy.photo.caption} ${lotTitle(opportunity.lot)}`}
          source={opportunity.lot.photoLink}
        />
        <Stack gap={Space.XXSMALL}>
          <Text isSingleLine size={TextSize.TINY} tone={Emphasis.SOFT}>
            {lotNumberText(opportunity.lot.sourceIdentifier)}
          </Text>
          <Text size={TextSize.BODY} tone={Emphasis.DEFAULT} weight={TextWeight.SEMIBOLD}>
            {opportunity.lot.address}
          </Text>
          {terms.length === 0 ? null : (
            <Text size={TextSize.TINY} tone={Emphasis.SOFT}>
              {terms}
            </Text>
          )}
          <Text size={TextSize.TINY} tone={Emphasis.SOFT}>
            {registeredText(formatCalendarDate(bid.registeredOn))}
          </Text>
          {bid.isAboveCeiling ? (
            <Text size={TextSize.CAPTION} tone={Tone.DANGER} weight={TextWeight.SEMIBOLD}>
              {copy.bid.aboveCeiling}
            </Text>
          ) : null}
        </Stack>
      </Stack>
    </>
  );
}

type BidRowProps = { item: GroupBid };
