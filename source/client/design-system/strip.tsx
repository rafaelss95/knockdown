import type { ReactNode } from 'react';
import {
  Alignment,
  Direction,
  Justification,
  PhoneLayout,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { Surface, SurfaceElement, SurfaceLook } from '#source/client/design-system/surface';

export function Strip(props: StripProps): ReactNode {
  return (
    <Surface element={SurfaceElement.DIV} look={SurfaceLook.CARD}>
      <Stack
        align={Alignment.CENTER}
        direction={Direction.ROW}
        gap={Space.XLARGE}
        justify={Justification.BETWEEN}
        phoneLayout={PhoneLayout.COLUMN}
      >
        {props.children}
      </Stack>
    </Surface>
  );
}

type StripProps = {
  children: ReactNode;
};
