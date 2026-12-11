import type { ReactNode } from 'react';
import type { FillLevel } from '#source/client/design-system/fill-mark.tsx';
import { Badge, BadgeTone } from '#source/client/design-system/badge.tsx';
import { FillMark } from '#source/client/design-system/fill-mark.tsx';
import { Text, TextSize, TextTone, TextWeight } from '#source/client/design-system/typography.tsx';

export function TriggerRowContent(props: TriggerRowContentProps): ReactNode {
  const { row } = props;
  return (
    <>
      {row.fill == null ? null : <FillMark level={row.fill} />}
      <span className="row-trigger-title">
        <Text size={TextSize.SMALL}>{row.title}</Text>
        {row.badge == null ? null : <Badge tone={BadgeTone.NEUTRAL}>{row.badge}</Badge>}
        {row.note == null ? null : (
          <Text size={TextSize.TINY} tone={TextTone.SOFT}>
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

type TriggerRowContentProps = {
  row: TriggerRow;
};
