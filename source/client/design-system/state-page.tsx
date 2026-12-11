import type { ReactNode } from 'react';
import { AlertRegion } from '#source/client/design-system/alert-region';
import { Box, BoxLook } from '#source/client/design-system/box';

export function StatePage(props: StatePageProps): ReactNode {
  const box = <Box look={BoxLook.STATE}>{props.children}</Box>;
  return props.isAlert === true ? <AlertRegion>{box}</AlertRegion> : box;
}

type StatePageProps = {
  children: ReactNode;
  isAlert?: boolean | undefined;
};
