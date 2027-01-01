import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import { IconButton, IconButtonShape } from '#source/client/design-system/button';
import { useWindowOpen } from '#source/client/design-system/window-route';

export function PendingDialogTrigger(props: PendingDialogTriggerProps): ReactNode {
  const open = useWindowOpen({ route: props.route });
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
