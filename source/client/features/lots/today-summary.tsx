import type { ReactNode } from 'react';
import { Fragment } from 'react';
import type { GroupLotsView } from '#source/contract/api';
import { FigureList } from '#source/client/design-system/figure-list';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { TextLink } from '#source/client/design-system/text-link';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import { formatShortDate } from '#source/client/format';
import { contentKey } from '#source/client/keys';
import { lotPath } from '#source/client/paths';
import { screenCopy } from '#source/client/texts/screen-copy';

export function TodaySummary(props: TodaySummaryProps): ReactNode {
  const { worthwhileCount, worthwhileLaterCount } = props.digest;
  return (
    <Panel look={PanelLook.PLAIN} title={screenCopy.today.summary}>
      <FigureList
        figures={[
          {
            label: screenCopy.today.worthwhileNow,
            tone: Tone.SUCCESS,
            value: String(worthwhileCount - worthwhileLaterCount),
          },
          { label: screenCopy.today.worthwhileLater, value: String(worthwhileLaterCount) },
          { label: screenCopy.today.belowTarget, value: String(props.digest.belowTargetCount) },
        ]}
        isAlignedWithCards
      />
      {props.digest.auctions.length > 0 ? (
        <Paragraph size={TextSize.SMALL} tone={Emphasis.SOFT}>
          {screenCopy.today.auctionsPrefix}{' '}
          {props.digest.auctions.map((auction, index) => (
            <Fragment key={contentKey(auction)}>
              {index > 0 ? <> · </> : null}
              <TextLink href={lotPath(auction.opportunityId)}>{auction.address}</TextLink>{' '}
              {formatShortDate(auction.startsOn)}
            </Fragment>
          ))}
        </Paragraph>
      ) : null}
    </Panel>
  );
}

type TodaySummaryProps = { digest: GroupLotsView['digest'] };
