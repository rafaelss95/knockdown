import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api';
import type { Activity } from '#source/contract/shared';
import { activityDetail } from '#source/client/activity';
import { copy } from '#source/client/copy';
import { Collapsible } from '#source/client/design-system/collapsible';
import { List } from '#source/client/design-system/list';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, Text, TextSize } from '#source/client/design-system/typography';
import { formatDateTime, formatMoney } from '#source/client/format';
import { contentKey } from '#source/client/keys';
import { activityLabel } from '#source/client/texts/group-labels';
import { lotFieldLabel } from '#source/client/texts/lot-labels';
import { entryCountText } from '#source/client/texts/sentences';

export function HistoryPanel(props: LotRecordsProps): ReactNode {
  return (
    <Panel look={PanelLook.PLAIN} title={copy.common.history}>
      <List.Root>
        {props.view.versions.map((version) => (
          <List.Item key={contentKey(version)}>
            <Text size={TextSize.SMALL}>
              {formatDateTime(version.createdAt)} · {version.origin} ·{' '}
              {formatMoney(version.lot.priceInCents)}
              {version.changedFields.length > 0
                ? ` · ${version.changedFields.map((field) => lotFieldLabel(field)).join(', ')}`
                : ''}
            </Text>
          </List.Item>
        ))}
      </List.Root>
    </Panel>
  );
}

export function LotActivityPanel(props: LotRecordsProps): ReactNode {
  const authorOf = (activity: Activity): string => {
    if (activity.createdBy == null) {
      return copy.common.automaticAuthor;
    }
    return props.view.people.find((person) => person.id === activity.createdBy)?.displayName ?? '';
  };
  return props.view.activities.length > 0 ? (
    <Panel look={PanelLook.PLAIN} title={copy.lot.activity}>
      <Collapsible label={entryCountText(props.view.activities.length)}>
        <List.Root>
          {props.view.activities.map((activity) => (
            <List.Item key={contentKey(activity)}>
              <Paragraph size={TextSize.SMALL}>{activityText(activity)}</Paragraph>
              <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
                {authorOf(activity)} · {formatDateTime(activity.createdAt)}
              </Paragraph>
            </List.Item>
          ))}
        </List.Root>
      </Collapsible>
    </Panel>
  ) : null;
}

function activityText(activity: Activity): string {
  const detail = activityDetail(activity);
  const label = activityLabel(activity.kind);
  return detail.length === 0 ? label : `${label}: ${detail}`;
}

type LotRecordsProps = { view: LotPageView };
