import type { ReactNode } from 'react';
import { Fragment } from 'react';
import type { GroupLotsView } from '#source/contract/api.ts';
import { copy, todayWorthwhileText } from '#source/client/copy.ts';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import { formatShortDate } from '#source/client/format.ts';
import { contentKey } from '#source/client/keys.ts';
import { lotPath } from '#source/client/paths.ts';

export function TodaySummary(props: TodaySummaryProps): ReactNode {
  const laterCount = (): number =>
    props.digest.worthwhile.filter((lot) => lot.laterStageNumber != null).length;
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.todaySummary}>
      <p className="today-line">
        {todayWorthwhileText(
          props.digest.worthwhile.length - laterCount(),
          laterCount(),
          props.digest.belowTargetCount,
        )}
      </p>
      {props.digest.auctions.length > 0 ? (
        <p className="today-auctions">
          {copy.todayAuctionsPrefix}{' '}
          {props.digest.auctions.map((auction, index) => (
            <Fragment key={contentKey(auction)}>
              {index > 0 ? <> · </> : null}
              <a href={lotPath(auction.opportunityId)}>{auction.address}</a>{' '}
              {formatShortDate(auction.startsOn)}
            </Fragment>
          ))}
        </p>
      ) : null}
    </Panel>
  );
}

type TodaySummaryProps = {
  digest: GroupLotsView['digest'];
};
