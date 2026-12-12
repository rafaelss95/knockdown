import type { ReactNode } from 'react';
import { Group, GroupLook } from '#source/client/design-system/form';
import { Direction, Space, Stack } from '#source/client/design-system/layout';

export function ActionGroup(props: ActionGroupProps): ReactNode {
  return (
    <Group label={props.label} look={GroupLook.ACTIONS}>
      {props.children}
    </Group>
  );
}

export function RowActions(props: RowActionsProps): ReactNode {
  return (
    <Stack direction={Direction.ROW} gap={Space.XSMALL} isRaised>
      {props.children}
    </Stack>
  );
}

type RowActionsProps = { readonly children: ReactNode };

type ActionGroupProps = { readonly children: ReactNode; readonly label: string };
