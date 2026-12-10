import type { ReactNode } from 'react';
import type { UpcomingStage } from '#source/domain/sale-terms.ts';
import { copy, dayCountText, momentText, stageLabel } from '#source/client/copy.ts';
import { formatCalendarDate, formatMoney } from '#source/client/format.ts';

const SOON_DAY_COUNT = 2;

export function StageDeadline(props: StageDeadlineProps): ReactNode {
  if (props.stage == null) {
    return props.showsMissing ? <p className="deadline muted">{copy.auctionDatesPending}</p> : null;
  }
  return (
    <p className="deadline">
      <span className="label">{copy.nextAuction}</span>{' '}
      <time dateTime={dateTimeOf(props.stage)}>
        {stageLabel(props.stage.stageNumber)} ·{' '}
        {momentText(formatCalendarDate(props.stage.startsOn), props.stage.startsAt)}
      </time>{' '}
      <span
        className="badge"
        data-tone={props.stage.dayCount <= SOON_DAY_COUNT ? 'warning' : undefined}
      >
        {dayCountText(props.stage.dayCount)}
      </span>
      {props.showsPrice && props.stage.minimumPriceInCents != null ? (
        <>
          {' '}
          <span className="muted">
            {copy.stagePrice} {formatMoney(props.stage.minimumPriceInCents)}
          </span>
        </>
      ) : null}
    </p>
  );
}

function dateTimeOf(stage: UpcomingStage): string {
  return stage.startsAt == null ? stage.startsOn : `${stage.startsOn}T${stage.startsAt}-03:00`;
}

type StageDeadlineProps = {
  showsMissing: boolean;
  showsPrice: boolean;
  stage: UpcomingStage | null;
};
