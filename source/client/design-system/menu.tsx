import type { ReactNode, RefObject } from 'react';
import { Menu as BaseMenu } from '@base-ui/react/menu';
import { useContext, useDeferredValue } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import { Avatar, AvatarSize } from '#source/client/design-system/avatar';
import {
  ButtonContent,
  buttonClasses,
  ButtonSize,
  ButtonLook,
  SelectorFace,
} from '#source/client/design-system/button';
import { DialogPopupContext } from '#source/client/design-system/dialog-route';
import { CheckIcon, ChevronDownIcon, MoreIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/button.css';
import '#source/client/design-system/menu.css';
import { Emphasis } from '#source/client/design-system/tone';
import { Tooltip } from '#source/client/design-system/tooltip';
import { Paragraph, Text, TextSize, TextWeight } from '#source/client/design-system/typography';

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

function MenuRoot(props: MenuProps): ReactNode {
  const layer = useMenuLayer();
  return (
    <BaseMenu.Root
      defaultOpen={props.isOpenAtStart}
      modal={false}
      onOpenChange={(isOpen) => props.onOpenChange?.(isOpen)}
    >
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
          data-layer={layer}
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

function AnchoredMenu(props: AnchoredMenuProps): ReactNode {
  const isMounted = useDeferredValue(true, false);
  const layer = useMenuLayer();
  return (
    <BaseMenu.Root
      modal={false}
      onOpenChange={(isOpen, details) => {
        if (isOpen || props.anchor.current?.contains(eventTarget(details.event)) === true) {
          return;
        }
        props.onClose();
      }}
      open={isMounted && props.isOpen}
    >
      <BaseMenu.Portal>
        <BaseMenu.Positioner
          align="end"
          anchor={props.anchor}
          className="menu-positioner"
          data-layer={layer}
          sideOffset={MENU_OFFSET_IN_PIXELS}
        >
          <BaseMenu.Popup aria-label={props.label} className="menu-list menu-panel">
            <div className="menu-label">
              <Text isLabel size={TextSize.CAPTION} tone={Emphasis.SOFT}>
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

function useMenuLayer(): string | undefined {
  return useContext(DialogPopupContext) == null ? undefined : 'dialog';
}

function MenuLink(props: MenuLinkProps): ReactNode {
  const link = (
    <BaseMenu.LinkItem
      aria-current={props.isCurrent === true ? 'true' : undefined}
      className="menu-choice"
      closeOnClick
      data-look={props.isQuiet === true ? 'quiet' : undefined}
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
          onClick={() => {
            secondaryAction.onClick();
          }}
        >
          <secondaryAction.icon />
        </BaseMenu.Item>
      </Tooltip>
    </div>
  );
}

function MenuAction(props: MenuActionProps): ReactNode {
  return (
    <BaseMenu.Item className="menu-choice" data-look={actionLook(props)} onClick={props.onClick}>
      {props.icon == null ? null : <props.icon />}
      {props.description == null ? (
        props.children
      ) : (
        <span className="menu-choice-text">
          <Text size={TextSize.MEDIUM} weight={TextWeight.SEMIBOLD}>
            {props.children}
          </Text>
          <Text size={TextSize.SMALL} tone={Emphasis.SOFT}>
            {props.description}
          </Text>
        </span>
      )}
    </BaseMenu.Item>
  );
}

function MenuDivider(): ReactNode {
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
        <Paragraph size={TextSize.SMALL} tone={Emphasis.SOFT}>
          {props.detail}
        </Paragraph>
        <Paragraph size={TextSize.CAPTION} tone={Emphasis.FAINT}>
          {props.note}
        </Paragraph>
      </div>
    </div>
  );
}

function MenuNote(props: MenuNoteProps): ReactNode {
  return (
    <div className="menu-note">
      <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
        {props.children}
      </Paragraph>
    </div>
  );
}

function actionLook(props: MenuActionProps): string | undefined {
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
  const classes = buttonClasses(props.look, ButtonSize.SMALL);
  return (
    <BaseMenu.Trigger className={classes.className} data-size={classes.size}>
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
      return <ButtonTrigger icon={props.icon} label={props.label} look={undefined} />;
    case MenuTriggerLook.PRIMARY:
      return <ButtonTrigger icon={props.icon} label={props.label} look={ButtonLook.PRIMARY} />;
    case MenuTriggerLook.ICON:
      return <IconTrigger icon={props.icon} label={props.label} tooltip={props.tooltip} />;
    case MenuTriggerLook.CHIP:
      return <BaseMenu.Trigger className="filter-button">{props.label}</BaseMenu.Trigger>;
    case MenuTriggerLook.SELECTOR:
      return (
        <BaseMenu.Trigger className="menu-selector">
          <SelectorFace label={props.label} />
        </BaseMenu.Trigger>
      );
  }
}

export const Menu = {
  Action: MenuAction,
  Anchored: AnchoredMenu,
  Divider: MenuDivider,
  Link: MenuLink,
  Note: MenuNote,
  Root: MenuRoot,
} as const;

type ButtonTriggerProps = {
  icon: IconComponent | undefined;
  label: string;
  look: ButtonLook | undefined;
};

type IdentityCardProps = {
  action: ReactNode;
  avatarText: string;
  detail: string;
  name: string;
  note: string;
};

type MenuProps = {
  align?: MenuAlignment | undefined;
  children: ReactNode;
  icon?: IconComponent | undefined;
  isOpenAtStart?: boolean | undefined;
  label: string;
  look: MenuTriggerLook;
  onOpenChange?: ((isOpen: boolean) => void) | undefined;
  tooltip?: string | undefined;
};

type AnchoredMenuProps = {
  anchor: RefObject<HTMLElement | null>;
  children: ReactNode;
  isOpen: boolean;
  label: string;
  onClose: () => void;
};

type IconTriggerProps = {
  icon: IconComponent | undefined;
  label: string;
  tooltip: string | undefined;
};

type MenuTriggerProps = {
  icon?: IconComponent | undefined;
  label: string;
  look: MenuTriggerLook;
  tooltip?: string | undefined;
};

type MenuLinkProps = {
  children: ReactNode;
  href: string;
  isCurrent?: boolean | undefined;
  isQuiet?: boolean | undefined;
  secondaryAction?: MenuSecondaryAction | undefined;
  trailingIcon?: IconComponent | undefined;
};

type MenuSecondaryAction = { icon: IconComponent; label: string; onClick: () => void };

type MenuActionProps = {
  children: ReactNode;
  description?: string | undefined;
  icon?: IconComponent | undefined;
  onClick: () => void;
};

type MenuNoteProps = { children: ReactNode };
