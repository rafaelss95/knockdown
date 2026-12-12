import type { ReactNode } from 'react';
import { Space, Stack, StackWidth } from '#source/client/design-system/layout';

export function CenteredColumn(props: CenteredColumnProps): ReactNode {
  return (
    <Stack gap={Space.XLARGE} width={StackWidth.READING}>
      {props.children}
    </Stack>
  );
}

type CenteredColumnProps = { readonly children: ReactNode };
