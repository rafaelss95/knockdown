import type { ReactNode } from 'react';
import { Fragment } from 'react';
import type { GroupLotsView } from '#source/contract/api.ts';
import { copy } from '#source/client/copy.ts';
import { FigureList, FigureTone } from '#source/client/design-system/figure-list.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import { TextLink } from '#source/client/design-system/text-link.tsx';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography.tsx';
import { formatShortDate } from '#source/client/format.ts';
import { contentKey } from '#source/client/keys.ts';
import { lotPath } from '#source/client/paths.ts';

export function TodaySummary(props: TodaySummaryProps): ReactNode {
  const laterCount = (): number =>
    props.digest.worthwhile.filter((lot) => lot.laterStageNumber != null).length;
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.todaySummary}>
      <FigureList
        figures={[
          {
            label: copy.todayWorthwhileNow,
            tone: FigureTone.SUCCESS,
            value: String(props.digest.worthwhile.length - laterCount()),
          },
          { label: copy.todayWorthwhileLater, value: String(laterCount()) },
          { label: copy.todayBelowTarget, value: String(props.digest.belowTargetCount) },
        ]}
      />
      {props.digest.auctions.length > 0 ? (
        <Paragraph size={TextSize.SMALL} tone={TextTone.SOFT}>
          {copy.todayAuctionsPrefix}{' '}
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

type TodaySummaryProps = {
  digest: GroupLotsView['digest'];
};
