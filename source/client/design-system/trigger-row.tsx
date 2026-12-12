import type { ReactNode } from 'react';
import type { FillLevel } from '#source/client/design-system/fill-mark';
import { Badge } from '#source/client/design-system/badge';
import { FillMark } from '#source/client/design-system/fill-mark';
import '#source/client/design-system/trigger-row.css';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Text, TextSize, TextWeight } from '#source/client/design-system/typography';

export function TriggerRowContent(props: TriggerRowContentProps): ReactNode {
  const { row } = props;
  return (
    <>
      {row.fill == null ? null : <FillMark level={row.fill} />}
      <span className="row-trigger-title">
        <Text size={TextSize.SMALL}>{row.title}</Text>
        {row.badge == null ? null : <Badge tone={Tone.NEUTRAL}>{row.badge}</Badge>}
        {row.note == null ? null : (
          <Text size={TextSize.TINY} tone={Emphasis.SOFT}>
            {row.note}
          </Text>
        )}
      </span>
      {row.value == null ? null : (
        <span className="row-trigger-value">
          <Text isNumeric size={TextSize.SMALL} weight={TextWeight.SEMIBOLD}>
            {row.value}
          </Text>
        </span>
      )}
    </>
  );
}

export type TriggerRow = {
  badge?: string | null | undefined;
  fill?: FillLevel | null | undefined;
  note?: string | null | undefined;
  title: string;
  value?: string | null | undefined;
};

type TriggerRowContentProps = { row: TriggerRow };
