import type { ReactNode } from 'react';
import { Box, BoxLook } from '#source/client/design-system/box.tsx';

export function Strip(props: StripProps): ReactNode {
  return <Box look={BoxLook.STRIP}>{props.children}</Box>;
}

type StripProps = {
  children: ReactNode;
};
