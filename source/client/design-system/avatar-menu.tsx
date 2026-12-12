import type { ReactNode } from 'react';
import { Popover } from '@base-ui/react/popover';
import { Avatar, AvatarSize } from '#source/client/design-system/avatar';
import '#source/client/design-system/avatar-menu.css';
import '#source/client/design-system/menu.css';

const POPUP_OFFSET_IN_PIXELS = 8;

export function AvatarMenu(props: AvatarMenuProps): ReactNode {
  return (
    <Popover.Root onOpenChange={props.onOpenChange} open={props.isOpen}>
      <Popover.Trigger aria-label={props.label} className="account-button">
        <Avatar size={AvatarSize.MEDIUM} text={props.avatarText} />
      </Popover.Trigger>
      <Popover.Portal keepMounted>
        <Popover.Positioner
          align="end"
          className="menu-positioner"
          sideOffset={POPUP_OFFSET_IN_PIXELS}
        >
          <Popover.Popup className="account-panel menu-panel">{props.children}</Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

type AvatarMenuProps = {
  readonly avatarText: string;
  readonly children: ReactNode;
  readonly isOpen: boolean;
  readonly label: string;
  readonly onOpenChange: (isOpen: boolean) => void;
};
