import type { ReactNode } from 'react';
import { Columns, Space, Stack, StackElement } from '#source/client/design-system/layout';

export function SplitLayout(props: SplitLayoutProps): ReactNode {
  return (
    <Columns
      isMainWide={props.isMainWide}
      main={<Stack gap={Space.LARGE}>{props.main}</Stack>}
      side={
        <Stack element={StackElement.ASIDE} gap={Space.MEDIUM} label={props.sideLabel}>
          {props.side}
        </Stack>
      }
    />
  );
}

type SplitLayoutProps = {
  isMainWide?: boolean | undefined;
  main: ReactNode;
  side: ReactNode;
  sideLabel: string;
};
