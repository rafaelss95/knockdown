import type { ReactNode } from 'react';
import { Fragment } from 'react';
import type { GroupLotsView } from '#source/contract/api';
import { copy } from '#source/client/copy';
import { FigureList, FigureTone } from '#source/client/design-system/figure-list';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { TextLink } from '#source/client/design-system/text-link';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { formatShortDate } from '#source/client/format';
import { contentKey } from '#source/client/keys';
import { lotPath } from '#source/client/paths';

export function TodaySummary(props: TodaySummaryProps): ReactNode {
  const laterCount = (): number =>
    props.digest.worthwhile.filter((lot) => lot.laterStageNumber != null).length;
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.today.summary}>
      <FigureList
        figures={[
          {
            label: copy.today.worthwhileNow,
            tone: FigureTone.SUCCESS,
            value: String(props.digest.worthwhile.length - laterCount()),
          },
          { label: copy.today.worthwhileLater, value: String(laterCount()) },
          { label: copy.today.belowTarget, value: String(props.digest.belowTargetCount) },
        ]}
        isAlignedWithCards
      />
      {props.digest.auctions.length > 0 ? (
        <Paragraph size={TextSize.SMALL} tone={TextTone.SOFT}>
          {copy.today.auctionsPrefix}{' '}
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

type TodaySummaryProps = { readonly digest: GroupLotsView['digest'] };
