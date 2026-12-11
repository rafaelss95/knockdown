import type { ReactNode } from 'react';
import { Box, BoxElement, BoxLook } from '#source/client/design-system/box.tsx';

export function SplitLayout(props: SplitLayoutProps): ReactNode {
  return (
    <Box look={BoxLook.COLUMNS}>
      <Box look={BoxLook.COLUMNS_MAIN}>{props.main}</Box>
      <Box element={BoxElement.ASIDE} label={props.sideLabel} look={BoxLook.COLUMNS_SIDE}>
        {props.side}
      </Box>
    </Box>
  );
}

type SplitLayoutProps = {
  main: ReactNode;
  side: ReactNode;
  sideLabel: string;
};
