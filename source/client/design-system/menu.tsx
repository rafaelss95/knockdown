import type { ReactNode, RefObject } from 'react';
import { Menu as BaseMenu } from '@base-ui/react/menu';
import type { IconComponent } from '#source/client/design-system/icon';
import {
  Button,
  ButtonContent,
  buttonLook,
  ButtonSize,
  ButtonTone,
} from '#source/client/design-system/button';
import { CheckIcon, ChevronDownIcon } from '#source/client/design-system/icon';
import { Tooltip } from '#source/client/design-system/tooltip';
import {
  Paragraph,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';

const MENU_OFFSET_IN_PIXELS = 8;

export enum MenuAlignment {
  END = 'end',
  START = 'start',
}

export enum MenuTriggerLook {
  BUTTON = 'button',
  CHIP = 'chip',
  PRIMARY = 'primary',
  SELECTOR = 'selector',
}

export function Menu(props: MenuProps): ReactNode {
  return (
    <BaseMenu.Root modal={false} onOpenChange={(isOpen) => props.onOpenChange?.(isOpen)}>
      <MenuTrigger icon={props.icon} label={props.label} look={props.look} />
      <BaseMenu.Portal>
        <BaseMenu.Positioner
          align={props.align ?? MenuAlignment.START}
          className="menu-positioner"
          sideOffset={MENU_OFFSET_IN_PIXELS}
        >
          <BaseMenu.Popup className="menu-panel menu-list">{props.children}</BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  );
}

export function SplitMenu(props: SplitMenuProps): ReactNode {
  const look = buttonLook(ButtonTone.PRIMARY, ButtonSize.SMALL);
  return (
    <span className="split-button">
      <Button isBusy={props.isBusy} onClick={props.onClick} size={ButtonSize.SMALL}>
        {props.label}
      </Button>
      <BaseMenu.Root modal={false}>
        <Tooltip label={props.menuLabel}>
          <BaseMenu.Trigger
            aria-label={props.menuLabel}
            className={look.className}
            data-size={look.size}
          >
            <ChevronDownIcon />
          </BaseMenu.Trigger>
        </Tooltip>
        <BaseMenu.Portal>
          <BaseMenu.Positioner
            align={MenuAlignment.END}
            className="menu-positioner"
            sideOffset={MENU_OFFSET_IN_PIXELS}
          >
            <BaseMenu.Popup className="menu-panel menu-list">{props.children}</BaseMenu.Popup>
          </BaseMenu.Positioner>
        </BaseMenu.Portal>
      </BaseMenu.Root>
    </span>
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
          <BaseMenu.Popup aria-label={props.label} className="menu-panel menu-list">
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

function MenuTrigger(props: MenuTriggerProps): ReactNode {
  switch (props.look) {
    case MenuTriggerLook.BUTTON:
      return <ButtonTrigger icon={props.icon} label={props.label} tone={undefined} />;
    case MenuTriggerLook.PRIMARY:
      return <ButtonTrigger icon={props.icon} label={props.label} tone={ButtonTone.PRIMARY} />;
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
  icon: IconComponent | undefined;
  label: string;
  tone: ButtonTone | undefined;
};

type MenuProps = {
  align?: MenuAlignment | undefined;
  children: ReactNode;
  icon?: IconComponent | undefined;
  label: string;
  look: MenuTriggerLook;
  onOpenChange?: ((isOpen: boolean) => void) | undefined;
};

type AnchoredMenuProps = {
  anchor: RefObject<HTMLElement | null>;
  children: ReactNode;
  isOpen: boolean;
  label: string;
  onClose: () => void;
};

type SplitMenuProps = {
  children: ReactNode;
  isBusy: boolean;
  label: string;
  menuLabel: string;
  onClick: () => unknown;
};

type MenuTriggerProps = {
  icon?: IconComponent | undefined;
  label: string;
  look: MenuTriggerLook;
};

type MenuLinkProps = {
  children: ReactNode;
  href: string;
  isCurrent?: boolean | undefined;
  isQuiet?: boolean | undefined;
  secondaryAction?: MenuSecondaryAction | undefined;
  trailingIcon?: IconComponent | undefined;
};

type MenuSecondaryAction = {
  icon: IconComponent;
  label: string;
  onClick: () => void;
};

type MenuActionProps = {
  children: ReactNode;
  description?: string | undefined;
  icon?: IconComponent | undefined;
  onClick: () => void;
};

type MenuNoteProps = {
  children: ReactNode;
};
