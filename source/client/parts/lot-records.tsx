import type { JSX } from '@solidjs/web';
import { For, Show } from 'solid-js';
import type { LotPageView } from '#source/contract/api.ts';
import type { Activity } from '#source/contract/shared.ts';
import { activityDetail } from '#source/client/activity.ts';
import { activityLabel, copy, entryCountText, lotFieldLabel } from '#source/client/copy.ts';
import { formatDateTime, formatMoney } from '#source/client/format.ts';

export function HistoryPanel(props: LotRecordsProps): JSX.Element {
  return (
    <section aria-labelledby="history-title" class="panel">
      <h2 id="history-title">{copy.history}</h2>
      <ol class="activity">
        <For each={props.view.versions}>
          {(version) => (
            <li>
              {formatDateTime(version.createdAt)} · {version.origin} ·{' '}
              {formatMoney(version.lot.priceInCents)}
              {version.changedFields.length > 0
                ? ` · ${version.changedFields.map((field) => lotFieldLabel(field)).join(', ')}`
                : ''}
            </li>
          )}
        </For>
      </ol>
    </section>
  );
}

export function LotActivityPanel(props: LotRecordsProps): JSX.Element {
  const authorOf = (activity: Activity): string => {
    if (activity.createdBy == null) {
      return copy.automaticAuthor;
    }
    return props.view.people.find((person) => person.id === activity.createdBy)?.displayName ?? '';
  };
  return (
    <Show when={props.view.activities.length > 0}>
      <section aria-labelledby="lot-activity-title" class="panel">
        <h2 id="lot-activity-title">{copy.lotActivity}</h2>
        <details>
          <summary>{entryCountText(props.view.activities.length)}</summary>
          <ol class="activity">
            <For each={props.view.activities}>
              {(activity) => (
                <li>
                  <p>{activityText(activity)}</p>
                  <p class="muted">
                    {authorOf(activity)} · {formatDateTime(activity.createdAt)}
                  </p>
                </li>
              )}
            </For>
          </ol>
        </details>
      </section>
    </Show>
  );
}

function activityText(activity: Activity): string {
  const detail = activityDetail(activity);
  const label = activityLabel(activity.kind);
  return detail.length === 0 ? label : `${label}: ${detail}`;
}

type LotRecordsProps = {
  view: LotPageView;
};
