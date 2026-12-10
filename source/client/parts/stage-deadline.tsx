import type { JSX } from '@solidjs/web';
import { Show } from 'solid-js';
import type { UpcomingStage } from '#source/domain/sale-terms.ts';
import { copy, dayCountText, momentText, stageLabel } from '#source/client/copy.ts';
import { formatCalendarDate, formatMoney } from '#source/client/format.ts';

const SOON_DAY_COUNT = 2;

export function StageDeadline(props: StageDeadlineProps): JSX.Element {
  return (
    <Show
      fallback={
        <Show when={props.showsMissing}>
          <p class="deadline muted">{copy.auctionDatesPending}</p>
        </Show>
      }
      when={props.stage}
    >
      {(stage) => (
        <p class="deadline">
          <span class="label">{copy.nextAuction}</span>{' '}
          <time datetime={dateTimeOf(stage())}>
            {stageLabel(stage().stageNumber)} ·{' '}
            {momentText(formatCalendarDate(stage().startsOn), stage().startsAt)}
          </time>{' '}
          <span
            class="badge"
            data-tone={stage().dayCount <= SOON_DAY_COUNT ? 'warning' : undefined}
          >
            {dayCountText(stage().dayCount)}
          </span>
          <Show when={props.showsPrice && stage().minimumPriceInCents != null}>
            {' '}
            <span class="muted">
              {copy.stagePrice} {formatMoney(stage().minimumPriceInCents)}
            </span>
          </Show>
        </p>
      )}
    </Show>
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
