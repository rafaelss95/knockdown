import type { ReactNode } from 'react';
import { lotNumberText } from '#source/client/copy';
import {
  Alignment,
  Direction,
  Justification,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { Text, TextSize, TextTone } from '#source/client/design-system/typography';

export function LotCardHead(props: LotCardHeadProps): ReactNode {
  return (
    <Stack
      align={Alignment.CENTER}
      direction={Direction.ROW}
      gap={Space.MEDIUM}
      justify={Justification.BETWEEN}
    >
      <Text isSingleLine size={TextSize.BODY} tone={TextTone.SOFT}>
        {lotNumberText(props.sourceIdentifier)}
      </Text>
      {props.badge}
    </Stack>
  );
}

type LotCardHeadProps = { readonly badge: ReactNode; readonly sourceIdentifier: string };
