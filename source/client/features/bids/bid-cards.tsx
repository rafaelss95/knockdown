import type { ReactNode } from 'react';
import type { GroupBid } from '#source/contract/shared';
import { bidProgressStatusLabel, copy, lotNumberText, registeredText } from '#source/client/copy';
import { Badge } from '#source/client/design-system/badge';
import { FigureList } from '#source/client/design-system/figure-list';
import {
  Alignment,
  Direction,
  Justification,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { CardGrid, MediaCard, MediaCardFooter } from '#source/client/design-system/media-card';
import {
  Paragraph,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';
import { bidTermsText } from '#source/client/features/bids/bid-lot';
import { BidRowActions } from '#source/client/features/bids/bid-row-actions';
import { bidTone, myShareText } from '#source/client/features/bids/bid-text';
import { formatCalendarDate, formatMoney, moneyOrDash } from '#source/client/format';
import { lotTitle } from '#source/client/lot-summary';
import { lotPath } from '#source/client/paths';

export function BidCards(props: BidCardsProps): ReactNode {
  return (
    <CardGrid>
      {props.bids.map((item) => (
        <BidCard item={item} key={item.bid.id} onChanged={props.onChanged} />
      ))}
    </CardGrid>
  );
}

function BidCard(props: BidCardProps): ReactNode {
  const { bid, opportunity } = props.item;
  const terms = bidTermsText(bid);
  return (
    <MediaCard
      href={lotPath(opportunity.id)}
      label={opportunity.lot.address}
      photo={{
        alt: `${copy.photo.caption} ${lotTitle(opportunity.lot)}`,
        missingText: copy.photo.missing,
        source: opportunity.lot.photoLink,
      }}
    >
      <Stack
        align={Alignment.CENTER}
        direction={Direction.ROW}
        gap={Space.MEDIUM}
        justify={Justification.BETWEEN}
      >
        <Text isSingleLine size={TextSize.BODY} tone={TextTone.SOFT}>
          {lotNumberText(opportunity.lot.sourceIdentifier)}
        </Text>
        <Badge tone={bidTone(bid.progressStatus)}>
          {bidProgressStatusLabel(bid.progressStatus)}
        </Badge>
      </Stack>
      <Paragraph size={TextSize.LARGE} weight={TextWeight.SEMIBOLD}>
        {opportunity.lot.address}
      </Paragraph>
      {terms.length === 0 ? null : (
        <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
          {terms}
        </Paragraph>
      )}
      <FigureList
        figures={[
          { label: copy.group.value, value: formatMoney(bid.amountInCents) },
          { label: copy.deal.myShare, value: myShareText(props.item) },
          { label: copy.verdict.ceiling, value: moneyOrDash(bid.ceilingInCents) },
          { label: copy.verdict.profit, value: moneyOrDash(bid.profitInCents) },
          { label: copy.bid.bidder, value: props.item.bidderName ?? copy.bid.bidderPending },
        ]}
      />
      {bid.isAboveCeiling ? (
        <Paragraph size={TextSize.SMALL} tone={TextTone.DANGER} weight={TextWeight.SEMIBOLD}>
          {copy.bid.aboveCeiling}
        </Paragraph>
      ) : null}
      <MediaCardFooter>
        <Paragraph size={TextSize.SMALL} tone={TextTone.FAINT}>
          {registeredText(formatCalendarDate(bid.registeredOn))}
        </Paragraph>
        <BidRowActions item={props.item} onChanged={props.onChanged} />
      </MediaCardFooter>
    </MediaCard>
  );
}

type BidCardProps = {
  item: GroupBid;
  onChanged: () => void;
};

type BidCardsProps = {
  bids: readonly GroupBid[];
  onChanged: () => void;
};
