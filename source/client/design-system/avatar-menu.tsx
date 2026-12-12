import type { ReactNode } from 'react';
import { Popover } from '@base-ui/react/popover';
import type { IconComponent } from '#source/client/design-system/icon';
import { Avatar, AvatarSize } from '#source/client/design-system/avatar';
import { Paragraph, TextSize, TextTone, TextWeight } from '#source/client/design-system/typography';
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
          <Popover.Popup className="menu-panel account-panel">{props.children}</Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function IdentityCard(props: IdentityCardProps): ReactNode {
  return (
    <div className="account-identity">
      <Avatar size={AvatarSize.LARGE} text={props.avatarText} />
      <div className="account-names">
        <div className="account-name">
          <Paragraph size={TextSize.MEDIUM} weight={TextWeight.SEMIBOLD}>
            {props.name}
          </Paragraph>
          {props.action}
        </div>
        <Paragraph size={TextSize.SMALL} tone={TextTone.SOFT}>
          {props.detail}
        </Paragraph>
        <Paragraph size={TextSize.CAPTION} tone={TextTone.FAINT}>
          {props.note}
        </Paragraph>
      </div>
    </div>
  );
}

export function PopoverLink(props: PopoverLinkProps): ReactNode {
  return (
    <a className="menu-item" href={props.href} onClick={() => props.onFollow?.()}>
      <props.icon />
      {props.children}
    </a>
  );
}

export function PopoverDivider(): ReactNode {
  return <hr className="menu-divider" />;
}

type AvatarMenuProps = {
  avatarText: string;
  children: ReactNode;
  isOpen: boolean;
  label: string;
  onOpenChange: (isOpen: boolean) => void;
};

type IdentityCardProps = {
  action: ReactNode;
  avatarText: string;
  detail: string;
  name: string;
  note: string;
};

type PopoverLinkProps = {
  children: ReactNode;
  href: string;
  icon: IconComponent;
  onFollow?: (() => void) | undefined;
};
