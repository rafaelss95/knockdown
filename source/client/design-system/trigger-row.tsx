import type { ReactNode } from 'react';
import type { FillLevel } from '#source/client/design-system/fill-mark.tsx';
import { Badge, BadgeTone } from '#source/client/design-system/badge.tsx';
import { Box, BoxElement, BoxLook } from '#source/client/design-system/box.tsx';
import { FillMark } from '#source/client/design-system/fill-mark.tsx';
import { Text, TextSize, TextTone, TextWeight } from '#source/client/design-system/typography.tsx';

export function TriggerRowContent(props: TriggerRowContentProps): ReactNode {
  const { row } = props;
  return (
    <>
      {row.fill == null ? null : <FillMark level={row.fill} />}
      <Box element={BoxElement.SPAN} look={BoxLook.TRIGGER_TITLE}>
        <Text size={TextSize.SMALL}>{row.title}</Text>
        {row.badge == null ? null : <Badge tone={BadgeTone.NEUTRAL}>{row.badge}</Badge>}
        {row.note == null ? null : (
          <Text size={TextSize.TINY} tone={TextTone.SOFT}>
            {row.note}
          </Text>
        )}
      </Box>
      {row.value == null ? null : (
        <Box element={BoxElement.SPAN} look={BoxLook.TRIGGER_VALUE}>
          <Text isNumeric size={TextSize.SMALL} weight={TextWeight.SEMIBOLD}>
            {row.value}
          </Text>
        </Box>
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
