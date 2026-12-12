import type { ReactNode, RefObject } from 'react';
import { Menu as BaseMenu } from '@base-ui/react/menu';
import type { IconComponent } from '#source/client/design-system/icon';
import { Avatar, AvatarSize } from '#source/client/design-system/avatar';
import {
  ButtonContent,
  buttonLook,
  ButtonSize,
  ButtonTone,
} from '#source/client/design-system/button';
import { CheckIcon, ChevronDownIcon, MoreIcon } from '#source/client/design-system/icon';
import { Tooltip } from '#source/client/design-system/tooltip';
import {
  Paragraph,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';
import '#source/client/design-system/button.css';
import '#source/client/design-system/menu.css';

const MENU_OFFSET_IN_PIXELS = 8;

export enum MenuAlignment {
  END = 'end',
  START = 'start',
}

export enum MenuTriggerLook {
  BUTTON = 'button',
  CHIP = 'chip',
  ICON = 'icon',
  PRIMARY = 'primary',
  SELECTOR = 'selector',
}

export function Menu(props: MenuProps): ReactNode {
  return (
    <BaseMenu.Root modal={false} onOpenChange={(isOpen) => props.onOpenChange?.(isOpen)}>
      <MenuTrigger
        icon={props.icon}
        label={props.label}
        look={props.look}
        tooltip={props.tooltip}
      />
      <BaseMenu.Portal>
        <BaseMenu.Positioner
          align={props.align ?? MenuAlignment.START}
          className="menu-positioner"
          sideOffset={MENU_OFFSET_IN_PIXELS}
        >
          <BaseMenu.Popup className="menu-list menu-panel" data-size={menuSize(props.look)}>
            {props.children}
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  );
}

export function AnchoredMenu(props: AnchoredMenuProps): ReactNode {
  return (
    <BaseMenu.Root
      modal={false}
      onOpenChange={(isOpen, details) => {
        if (isOpen || props.anchor.current?.contains(eventTarget(details.event)) === true) {
          return;
        }
        props.onClose();
      }}
      open={props.isOpen}
    >
      <BaseMenu.Portal>
        <BaseMenu.Positioner
          align="end"
          anchor={props.anchor}
          className="menu-positioner"
          sideOffset={MENU_OFFSET_IN_PIXELS}
        >
          <BaseMenu.Popup aria-label={props.label} className="menu-list menu-panel">
            <div className="menu-label">
              <Text isLabel size={TextSize.CAPTION} tone={TextTone.SOFT}>
                {props.label}
              </Text>
            </div>
            {props.children}
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  );
}

export function MenuLink(props: MenuLinkProps): ReactNode {
  const link = (
    <BaseMenu.LinkItem
      aria-current={props.isCurrent === true ? 'true' : undefined}
      className="menu-choice"
      closeOnClick
      data-tone={props.isQuiet === true ? 'quiet' : undefined}
      href={props.href}
    >
      {props.children}
      {props.isCurrent === true ? <CheckIcon /> : null}
      {props.trailingIcon == null ? null : <props.trailingIcon />}
    </BaseMenu.LinkItem>
  );
  const { secondaryAction } = props;
  return secondaryAction == null ? (
    link
  ) : (
    <div className="menu-row">
      {link}
      <Tooltip label={secondaryAction.label}>
        <BaseMenu.Item
          aria-label={secondaryAction.label}
          className="menu-row-action"
          onClick={() => secondaryAction.onClick()}
        >
          <secondaryAction.icon />
        </BaseMenu.Item>
      </Tooltip>
    </div>
  );
}

export function MenuAction(props: MenuActionProps): ReactNode {
  return (
    <BaseMenu.Item className="menu-choice" data-tone={actionTone(props)} onClick={props.onClick}>
      {props.icon == null ? null : <props.icon />}
      {props.description == null ? (
        props.children
      ) : (
        <span className="menu-choice-text">
          <Text size={TextSize.MEDIUM} weight={TextWeight.SEMIBOLD}>
            {props.children}
          </Text>
          <Text size={TextSize.SMALL} tone={TextTone.SOFT}>
            {props.description}
          </Text>
        </span>
      )}
    </BaseMenu.Item>
  );
}

export function MenuSeparator(): ReactNode {
  return <BaseMenu.Separator className="menu-divider" />;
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

export function MenuNote(props: MenuNoteProps): ReactNode {
  return (
    <div className="menu-note">
      <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
        {props.children}
      </Paragraph>
    </div>
  );
}

function actionTone(props: MenuActionProps): string | undefined {
  if (props.description != null) {
    return 'detailed';
  }
  return props.icon == null ? undefined : 'action';
}

function eventTarget(event: Event | undefined): Node | null {
  const target = event?.target;
  return target instanceof Node ? target : null;
}

function ButtonTrigger(props: ButtonTriggerProps): ReactNode {
  const look = buttonLook(props.tone, ButtonSize.SMALL);
  return (
    <BaseMenu.Trigger className={look.className} data-size={look.size}>
      <ButtonContent icon={props.icon} trailingIcon={ChevronDownIcon}>
        {props.label}
      </ButtonContent>
    </BaseMenu.Trigger>
  );
}

function menuSize(look: MenuTriggerLook): string | null {
  switch (look) {
    case MenuTriggerLook.BUTTON:
    case MenuTriggerLook.CHIP:
    case MenuTriggerLook.PRIMARY:
    case MenuTriggerLook.SELECTOR:
      return null;
    case MenuTriggerLook.ICON:
      return 'compact';
  }
}

function IconTrigger(props: IconTriggerProps): ReactNode {
  const TriggerIcon = props.icon ?? MoreIcon;
  return (
    <Tooltip label={props.tooltip ?? props.label}>
      <BaseMenu.Trigger aria-label={props.label} className="icon-action">
        <TriggerIcon />
      </BaseMenu.Trigger>
    </Tooltip>
  );
}

function MenuTrigger(props: MenuTriggerProps): ReactNode {
  switch (props.look) {
    case MenuTriggerLook.BUTTON:
      return <ButtonTrigger icon={props.icon} label={props.label} tone={undefined} />;
    case MenuTriggerLook.PRIMARY:
      return <ButtonTrigger icon={props.icon} label={props.label} tone={ButtonTone.PRIMARY} />;
    case MenuTriggerLook.ICON:
      return <IconTrigger icon={props.icon} label={props.label} tooltip={props.tooltip} />;
    case MenuTriggerLook.CHIP:
      return <BaseMenu.Trigger className="filter-button">{props.label}</BaseMenu.Trigger>;
    case MenuTriggerLook.SELECTOR:
      return (
        <BaseMenu.Trigger className="menu-selector">
          <span className="menu-selector-name">{props.label}</span>
          <ChevronDownIcon />
        </BaseMenu.Trigger>
      );
  }
}

type ButtonTriggerProps = {
  readonly icon: IconComponent | undefined;
  readonly label: string;
  readonly tone: ButtonTone | undefined;
};

type IdentityCardProps = {
  readonly action: ReactNode;
  readonly avatarText: string;
  readonly detail: string;
  readonly name: string;
  readonly note: string;
};

type MenuProps = {
  readonly align?: MenuAlignment | undefined;
  readonly children: ReactNode;
  readonly icon?: IconComponent | undefined;
  readonly label: string;
  readonly look: MenuTriggerLook;
  readonly onOpenChange?: ((isOpen: boolean) => void) | undefined;
  readonly tooltip?: string | undefined;
};

type AnchoredMenuProps = {
  readonly anchor: RefObject<HTMLElement | null>;
  readonly children: ReactNode;
  readonly isOpen: boolean;
  readonly label: string;
  readonly onClose: () => void;
};

type IconTriggerProps = {
  readonly icon: IconComponent | undefined;
  readonly label: string;
  readonly tooltip: string | undefined;
};

type MenuTriggerProps = {
  readonly icon?: IconComponent | undefined;
  readonly label: string;
  readonly look: MenuTriggerLook;
  readonly tooltip?: string | undefined;
};

type MenuLinkProps = {
  readonly children: ReactNode;
  readonly href: string;
  readonly isCurrent?: boolean | undefined;
  readonly isQuiet?: boolean | undefined;
  readonly secondaryAction?: MenuSecondaryAction | undefined;
  readonly trailingIcon?: IconComponent | undefined;
};

type MenuSecondaryAction = {
  readonly icon: IconComponent;
  readonly label: string;
  readonly onClick: () => void;
};

type MenuActionProps = {
  readonly children: ReactNode;
  readonly description?: string | undefined;
  readonly icon?: IconComponent | undefined;
  readonly onClick: () => void;
};

type MenuNoteProps = { readonly children: ReactNode };
