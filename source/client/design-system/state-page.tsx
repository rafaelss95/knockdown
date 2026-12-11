import type { ReactNode } from 'react';
import { Box, BoxLook } from '#source/client/design-system/box.tsx';

export function StatePage(props: StatePageProps): ReactNode {
  return (
    <Box isAlert={props.isAlert} look={BoxLook.STATE}>
      {props.children}
    </Box>
  );
}

type StatePageProps = {
  children: ReactNode;
  isAlert?: boolean | undefined;
};
