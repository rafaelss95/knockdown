import type { ReactNode } from 'react';
import { Box, BoxElement, BoxLook } from '#source/client/design-system/box';
import { Group, GroupLook } from '#source/client/design-system/form';

export function ActionGroup(props: ActionGroupProps): ReactNode {
  return (
    <Group label={props.label} look={GroupLook.ACTIONS}>
      {props.children}
    </Group>
  );
}

export function RowActions(props: RowActionsProps): ReactNode {
  return (
    <Box element={BoxElement.SPAN} look={BoxLook.ROW_ACTIONS}>
      {props.children}
    </Box>
  );
}

type RowActionsProps = {
  children: ReactNode;
};

type ActionGroupProps = {
  children: ReactNode;
  label: string;
};
