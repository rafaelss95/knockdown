import type { ReactNode } from 'react';
import {
  Alignment,
  Direction,
  Justification,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { Emphasis } from '#source/client/design-system/tone';
import { Text, TextSize } from '#source/client/design-system/typography';
import { lotNumberText } from '#source/client/texts/sentences';

export function LotCardHead(props: LotCardHeadProps): ReactNode {
  return (
    <Stack
      align={Alignment.CENTER}
      direction={Direction.ROW}
      gap={Space.MEDIUM}
      justify={Justification.BETWEEN}
    >
      <Text isSingleLine size={TextSize.BODY} tone={Emphasis.SOFT}>
        {lotNumberText(props.sourceIdentifier)}
      </Text>
      {props.badge}
    </Stack>
  );
}

type LotCardHeadProps = { badge: ReactNode; sourceIdentifier: string };
