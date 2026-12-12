import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import { IconButton, IconButtonShape } from '#source/client/design-system/button';
import { useDialogOpen } from '#source/client/design-system/dialog-route';

export function PendingDialogTrigger(props: PendingDialogTriggerProps): ReactNode {
  const open = useDialogOpen({ route: props.route });
  return (
    <IconButton
      icon={props.icon}
      label={props.label}
      onClick={() => {
        open.setOpen(true);
      }}
      shape={IconButtonShape.SQUARE}
    />
  );
}

type PendingDialogTriggerProps = { icon: IconComponent; label: string; route: string };
