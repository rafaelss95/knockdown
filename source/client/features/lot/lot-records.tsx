import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api.ts';
import type { Activity } from '#source/contract/shared.ts';
import { activityDetail } from '#source/client/activity.ts';
import { activityLabel, copy, entryCountText, lotFieldLabel } from '#source/client/copy.ts';
import { Collapsible } from '#source/client/design-system/collapsible.tsx';
import { List, ListItem } from '#source/client/design-system/list.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import { Paragraph, Text, TextSize, TextTone } from '#source/client/design-system/typography.tsx';
import { formatDateTime, formatMoney } from '#source/client/format.ts';
import { contentKey } from '#source/client/keys.ts';

export function HistoryPanel(props: LotRecordsProps): ReactNode {
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.history}>
      <List>
        {props.view.versions.map((version) => (
          <ListItem key={contentKey(version)}>
            <Text size={TextSize.SMALL}>
              {formatDateTime(version.createdAt)} · {version.origin} ·{' '}
              {formatMoney(version.lot.priceInCents)}
              {version.changedFields.length > 0
                ? ` · ${version.changedFields.map((field) => lotFieldLabel(field)).join(', ')}`
                : ''}
            </Text>
          </ListItem>
        ))}
      </List>
    </Panel>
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
    <Panel look={PanelStyle.PLAIN} title={copy.lotActivity}>
      <Collapsible label={entryCountText(props.view.activities.length)}>
        <List>
          {props.view.activities.map((activity) => (
            <ListItem key={contentKey(activity)}>
              <Paragraph size={TextSize.SMALL}>{activityText(activity)}</Paragraph>
              <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
                {authorOf(activity)} · {formatDateTime(activity.createdAt)}
              </Paragraph>
            </ListItem>
          ))}
        </List>
      </Collapsible>
    </Panel>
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
