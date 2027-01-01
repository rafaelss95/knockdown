import type { ReactNode } from 'react';
import type { GroupBid } from '#source/contract/shared';
import { copy } from '#source/client/copy';
import { Badge } from '#source/client/design-system/badge';
import { FigureList } from '#source/client/design-system/figure-list';
import { CardGrid, MediaCard } from '#source/client/design-system/media-card';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, TextSize, TextWeight } from '#source/client/design-system/typography';
import { BidRowActions } from '#source/client/features/bids/bid-row-actions';
import { bidTone, myShareText } from '#source/client/features/bids/bid-text';
import { bidTermsText } from '#source/client/features/common/bid-form';
import { HammerMark } from '#source/client/features/common/brand-mark';
import { LotCardHead } from '#source/client/features/common/lot-card-head';
import { formatCalendarDate, formatMoney, moneyOrDash } from '#source/client/format';
import { lotTitle } from '#source/client/lot-summary';
import { lotPath } from '#source/client/paths';
import { bidProgressStatusLabel } from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { registeredText } from '#source/client/texts/sentences';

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
      footer={
        <>
          <Paragraph size={TextSize.SMALL} tone={Emphasis.FAINT}>
            {registeredText(formatCalendarDate(bid.registeredOn))}
          </Paragraph>
          <BidRowActions item={props.item} onChanged={props.onChanged} />
        </>
      }
      href={lotPath(opportunity.id)}
      label={opportunity.lot.address}
      photo={{
        alt: `${screenCopy.photo.caption} ${lotTitle(opportunity.lot)}`,
        missingText: screenCopy.photo.missing,
        source: opportunity.lot.photoLink,
        waitMark: <HammerMark />,
      }}
    >
      <LotCardHead
        badge={
          <Badge tone={bidTone(bid.progressStatus)}>
            {bidProgressStatusLabel(bid.progressStatus)}
          </Badge>
        }
        sourceIdentifier={opportunity.lot.sourceIdentifier}
      />
      <Paragraph size={TextSize.LARGE} weight={TextWeight.SEMIBOLD}>
        {opportunity.lot.address}
      </Paragraph>
      {terms.length === 0 ? null : (
        <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
          {terms}
        </Paragraph>
      )}
      <BidFigures item={props.item} />
    </MediaCard>
  );
}

function BidFigures({ item }: BidFiguresProps): ReactNode {
  const { bid } = item;
  return (
    <>
      <FigureList
        figures={[
          { label: copy.group.value, value: formatMoney(bid.amountInCents) },
          { label: screenCopy.deal.myShare, value: myShareText(item) },
          { label: screenCopy.verdict.ceiling, value: moneyOrDash(bid.ceilingInCents) },
          { label: screenCopy.verdict.profit, value: moneyOrDash(bid.profitInCents) },
          { label: copy.bid.bidder, value: item.bidderName ?? copy.bid.bidderPending },
        ]}
      />
      {bid.isAboveCeiling ? (
        <Paragraph size={TextSize.SMALL} tone={Tone.DANGER} weight={TextWeight.SEMIBOLD}>
          {copy.bid.aboveCeiling}
        </Paragraph>
      ) : null}
    </>
  );
}

type BidCardProps = { item: GroupBid; onChanged: () => void };

type BidCardsProps = { bids: ReadonlyArray<GroupBid>; onChanged: () => void };

type BidFiguresProps = { item: GroupBid };
