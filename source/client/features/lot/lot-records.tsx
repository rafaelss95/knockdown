import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api.ts';
import type { Activity } from '#source/contract/shared.ts';
import { activityDetail } from '#source/client/activity.ts';
import { activityLabel, copy, entryCountText, lotFieldLabel } from '#source/client/copy.ts';
import { Collapsible } from '#source/client/design-system/collapsible.tsx';
import { formatDateTime, formatMoney } from '#source/client/format.ts';
import { contentKey } from '#source/client/keys.ts';

export function HistoryPanel(props: LotRecordsProps): ReactNode {
  return (
    <section aria-labelledby="history-title" className="panel">
      <h2 id="history-title">{copy.history}</h2>
      <ol className="activity">
        {props.view.versions.map((version) => (
          <li key={contentKey(version)}>
            {formatDateTime(version.createdAt)} · {version.origin} ·{' '}
            {formatMoney(version.lot.priceInCents)}
            {version.changedFields.length > 0
              ? ` · ${version.changedFields.map((field) => lotFieldLabel(field)).join(', ')}`
              : ''}
          </li>
        ))}
      </ol>
    </section>
  );
}

export function LotActivityPanel(props: LotRecordsProps): ReactNode {
  const authorOf = (activity: Activity): string => {
    if (activity.createdBy == null) {
      return copy.automaticAuthor;
    }
    return props.view.people.find((person) => person.id === activity.createdBy)?.displayName ?? '';
  };
  return props.view.activities.length > 0 ? (
    <section aria-labelledby="lot-activity-title" className="panel">
      <h2 id="lot-activity-title">{copy.lotActivity}</h2>
      <Collapsible label={entryCountText(props.view.activities.length)}>
        <ol className="activity">
          {props.view.activities.map((activity) => (
            <li key={contentKey(activity)}>
              <p>{activityText(activity)}</p>
              <p className="muted">
                {authorOf(activity)} · {formatDateTime(activity.createdAt)}
              </p>
            </li>
          ))}
        </ol>
      </Collapsible>
    </section>
  ) : null;
}

function activityText(activity: Activity): string {
  const detail = activityDetail(activity);
  const label = activityLabel(activity.kind);
  return detail.length === 0 ? label : `${label}: ${detail}`;
}

type LotRecordsProps = {
  view: LotPageView;
};
