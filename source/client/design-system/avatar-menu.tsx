import type { ReactNode } from 'react';
import { Popover } from '@base-ui/react/popover';
import { useRef } from 'react';
import { Avatar, AvatarSize } from '#source/client/design-system/avatar';
import { avatarButtonLabel } from '#source/client/design-system/avatar-button-label';
import '#source/client/design-system/avatar-menu.css';
import '#source/client/design-system/menu.css';
import { openingFocus } from '#source/client/design-system/opening-focus';

const POPUP_OFFSET_IN_PIXELS = 8;

export function AvatarMenu(props: AvatarMenuProps): ReactNode {
  const popupReference = useRef<HTMLDivElement>(null);
  return (
    <Popover.Root onOpenChange={props.onOpenChange} open={props.isOpen}>
      <Popover.Trigger
        aria-label={avatarButtonLabel(props.avatarText, props.label)}
        className="account-button"
      >
        <Avatar isDecorative size={AvatarSize.MEDIUM} text={props.avatarText} />
      </Popover.Trigger>
      <Popover.Portal keepMounted>
        <Popover.Positioner
          align="end"
          className="menu-positioner"
          sideOffset={POPUP_OFFSET_IN_PIXELS}
        >
          <Popover.Popup
            className="account-panel menu-panel"
            initialFocus={(interaction) => openingFocus(popupReference.current, interaction)}
            ref={popupReference}
          >
            {props.children}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

type AvatarMenuProps = {
  avatarText: string;
  children: ReactNode;
  isOpen: boolean;
  label: string;
  onOpenChange: (isOpen: boolean) => void;
};
