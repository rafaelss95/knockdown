import type { ReactNode } from 'react';
import { Box, BoxLook } from '#source/client/design-system/box.tsx';

export function CenteredColumn(props: CenteredColumnProps): ReactNode {
  return <Box look={BoxLook.CENTERED}>{props.children}</Box>;
}

type CenteredColumnProps = {
  children: ReactNode;
};
