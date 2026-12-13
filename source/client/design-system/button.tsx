import type { PointerEvent, ReactNode, RefObject } from 'react';
import { useState } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import { Avatar, AvatarSize } from '#source/client/design-system/avatar';
import { useIsFormBusy } from '#source/client/design-system/form-scope';
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  ChevronDownIcon,
  GripIcon,
} from '#source/client/design-system/icon';
import '#source/client/design-system/avatar-menu.css';
import '#source/client/design-system/button.css';
import '#source/client/design-system/count-badge.css';
import '#source/client/design-system/icon.css';
import '#source/client/design-system/menu.css';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Tooltip } from '#source/client/design-system/tooltip';
import { Text, TextSize, TextWeight } from '#source/client/design-system/typography';

export enum ButtonLook {
  DANGER = 'danger',
  PRIMARY = 'primary',
  SECONDARY = 'secondary',
  TEXT = 'text',
}

export enum ButtonSize {
  COMPACT = 'compact',
  SMALL = 'small',
}

export enum IconButtonShape {
  PILL = 'pill',
  SQUARE = 'square',
}

enum ButtonType {
  BUTTON = 'button',
  SUBMIT = 'submit',
}

export function Button(props: ButtonProps): ReactNode {
  const pending = usePendingClick(props.onClick);
  const isFormBusy = useIsFormBusy();
  const isBusy =
    props.isBusy === true || pending.isPending || (props.isSubmit === true && isFormBusy);
  const isDisabled = props.disabledReason != null;
  const button = (
    <button
      aria-busy={isBusy}
      aria-disabled={props.isExample === true || isDisabled ? 'true' : undefined}
      aria-expanded={props.isExpanded}
      aria-label={props.label}
      aria-pressed={props.isPressed}
      className={buttonClass(props.look ?? ButtonLook.PRIMARY)}
      data-disabled={isDisabled ? 'true' : undefined}
      data-example={props.isExample === true ? 'true' : undefined}
      data-size={sizeOf(props.size)}
      disabled={isBusy}
      onClick={() => {
        if (!isDisabled) {
          pending.click();
        }
      }}
      type={props.isSubmit === true ? ButtonType.SUBMIT : ButtonType.BUTTON}
    >
      {isBusy ? <span aria-hidden="true" className="button-spinner" /> : null}
      <ButtonContent icon={isBusy ? undefined : props.icon} trailingIcon={props.trailingIcon}>
        {props.children}
      </ButtonContent>
    </button>
  );
  return props.disabledReason == null ? (
    button
  ) : (
    <Tooltip label={props.disabledReason}>{button}</Tooltip>
  );
}

export function ChipButton(props: ChipButtonProps): ReactNode {
  return (
    <button
      aria-expanded={props.isExpanded}
      aria-label={props.label}
      className="filter-button"
      data-state={props.isActive ? 'active' : undefined}
      onClick={() => {
        props.onClick();
      }}
      type="button"
    >
      {props.children}
      {props.badge == null ? null : (
        <span aria-hidden="true" className="count-badge">
          {props.badge}
        </span>
      )}
    </button>
  );
}

export function RowButton(props: RowButtonProps): ReactNode {
  return (
    <button
      className="row-button"
      onClick={() => {
        props.onClick();
      }}
      type="button"
    >
      <RowContent
        icon={props.icon}
        label={props.label}
        note={props.note}
        trailingIcon={ArrowRightIcon}
      />
    </button>
  );
}

export function RowLink(props: RowLinkProps): ReactNode {
  return (
    <a className="row-button" href={props.href} rel="noreferrer" target="_blank">
      <RowContent icon={props.icon} label={props.label} trailingIcon={ArrowUpRightIcon} />
    </a>
  );
}

function usePendingClick(onClick: (() => unknown) | undefined): PendingClick {
  const [isPending, setIsPending] = useState(false);
  const click = (): void => {
    const result = onClick?.();
    if (result instanceof Promise) {
      setIsPending(true);
      void result.finally(() => {
        setIsPending(false);
      });
    }
  };
  return { click, isPending };
}

function RowContent(props: RowContentProps): ReactNode {
  return (
    <>
      <props.icon />
      <span className="row-button-label">
        <Text size={TextSize.SMALL} weight={TextWeight.SEMIBOLD}>
          {props.label}
        </Text>
      </span>
      {props.note == null ? (
        <props.trailingIcon tone={Emphasis.SOFT} />
      ) : (
        <Text size={TextSize.TINY} tone={Tone.WARNING}>
          {props.note}
        </Text>
      )}
    </>
  );
}

export function HandleButton(props: HandleButtonProps): ReactNode {
  return (
    <Tooltip label={props.tooltip}>
      <button
        aria-expanded={props.isExpanded ? 'true' : 'false'}
        aria-label={props.label}
        className="card-handle"
        onClick={() => {
          props.onClick();
        }}
        onPointerDown={props.onPointerDown}
        ref={props.ref}
        type="button"
      >
        <GripIcon />
      </button>
    </Tooltip>
  );
}

export function ButtonLink(props: ButtonLinkProps): ReactNode {
  return (
    <a
      aria-label={props.label}
      className={buttonClass(props.look ?? ButtonLook.PRIMARY)}
      data-size={sizeOf(props.size)}
      href={props.href}
      onClick={() => {
        props.onClick?.();
      }}
    >
      <ButtonContent icon={props.icon} trailingIcon={props.trailingIcon}>
        {props.children}
      </ButtonContent>
    </a>
  );
}

export function IconButton(props: IconButtonProps): ReactNode {
  const pending = usePendingClick(props.onClick);
  const isBusy = props.isBusy === true || pending.isPending;
  return (
    <Tooltip label={props.tooltip ?? props.label}>
      <button
        aria-busy={isBusy}
        aria-disabled={props.isExample === true ? 'true' : undefined}
        aria-label={props.label}
        aria-pressed={props.isPressed}
        className={iconButtonClass(props.shape)}
        data-example={props.isExample === true ? 'true' : undefined}
        data-shape={props.shape}
        data-tone={props.isDanger === true ? 'danger' : undefined}
        disabled={isBusy}
        onClick={() => {
          pending.click();
        }}
        type="button"
      >
        {isBusy ? <span aria-hidden="true" className="button-spinner" /> : <props.icon />}
        {props.badge == null ? null : (
          <span aria-hidden="true" className="count-badge">
            {props.badge}
          </span>
        )}
      </button>
    </Tooltip>
  );
}

function iconButtonClass(shape: IconButtonShape): string {
  switch (shape) {
    case IconButtonShape.PILL:
      return 'icon-pill';
    case IconButtonShape.SQUARE:
      return 'icon-action';
  }
}

export function SelectorFace(props: SelectorFaceProps): ReactNode {
  return (
    <>
      <span className="menu-selector-name">{props.label}</span>
      <ChevronDownIcon />
    </>
  );
}

export function PendingSelectorTrigger(props: PendingSelectorTriggerProps): ReactNode {
  return (
    <button
      aria-expanded="false"
      aria-haspopup="menu"
      className="menu-selector"
      onClick={props.onPress}
      type="button"
    >
      <SelectorFace label={props.label} />
    </button>
  );
}

export function PendingAvatarTrigger(props: PendingAvatarTriggerProps): ReactNode {
  return (
    <button
      aria-expanded="false"
      aria-haspopup="dialog"
      aria-label={props.label}
      className="account-button"
      onClick={props.onPress}
      type="button"
    >
      <Avatar size={AvatarSize.MEDIUM} text={props.avatarText} />
    </button>
  );
}

export function IconLink(props: IconLinkProps): ReactNode {
  return (
    <Tooltip label={props.label}>
      <a aria-label={props.label} className="icon-action" href={props.href}>
        <props.icon />
      </a>
    </Tooltip>
  );
}

export function ButtonContent(props: ButtonContentProps): ReactNode {
  return (
    <>
      {props.icon ? <props.icon /> : null}
      {props.children}
      {props.trailingIcon ? <props.trailingIcon /> : null}
    </>
  );
}

export enum ToggleLook {
  SEGMENT = 'segment',
  VIEW = 'view',
}

export function ToggleButton(props: ToggleButtonProps): ReactNode {
  return (
    <button
      aria-pressed={props.isPressed}
      className="toggle"
      data-look={props.look}
      onClick={props.onClick}
      type="button"
    >
      {props.children}
    </button>
  );
}

export function ZoomButton(props: ZoomButtonProps): ReactNode {
  return (
    <button
      aria-label={props.label}
      className="zoom-button"
      onClick={() => {
        props.onClick();
      }}
      type="button"
    >
      {props.children}
    </button>
  );
}

export function buttonClasses(
  look: ButtonLook | undefined,
  size: ButtonSize | undefined,
): ButtonClasses {
  return { className: buttonClass(look ?? ButtonLook.SECONDARY), size: sizeOf(size) };
}

function buttonClass(look: ButtonLook): string {
  switch (look) {
    case ButtonLook.DANGER:
      return 'button button-danger';
    case ButtonLook.PRIMARY:
      return 'button';
    case ButtonLook.SECONDARY:
      return 'button button-quiet';
    case ButtonLook.TEXT:
      return 'text-link';
  }
}

function sizeOf(size: ButtonSize | undefined): string | null {
  return size == null || size === ButtonSize.COMPACT ? null : size;
}

type ButtonClasses = { className: string; size: string | null };

type ChipButtonProps = {
  badge?: string | null | undefined;
  children: ReactNode;
  isActive: boolean;
  isExpanded: boolean;
  label?: string | undefined;
  onClick: () => void;
};

type PendingClick = { click: () => void; isPending: boolean };

type RowButtonProps = {
  icon: IconComponent;
  label: string;
  note?: string | undefined;
  onClick: () => void;
};

type RowLinkProps = { href: string; icon: IconComponent; label: string };

type RowContentProps = {
  icon: IconComponent;
  label: string;
  note?: string | undefined;
  trailingIcon: IconComponent;
};

type HandleButtonProps = {
  isExpanded: boolean;
  label: string;
  onClick: () => void;
  onPointerDown: (event: PointerEvent<HTMLButtonElement>) => void;
  ref: RefObject<HTMLButtonElement | null>;
  tooltip: string;
};

type ButtonContentProps = {
  children: ReactNode;
  icon?: IconComponent | undefined;
  trailingIcon?: IconComponent | undefined;
};

type ButtonProps = {
  children: ReactNode;
  disabledReason?: string | undefined;
  icon?: IconComponent | undefined;
  isBusy?: boolean | undefined;
  isExample?: boolean | undefined;
  isExpanded?: boolean | undefined;
  isPressed?: boolean | undefined;
  isSubmit?: boolean | undefined;
  label?: string | undefined;
  look?: ButtonLook | undefined;
  onClick?: (() => unknown) | undefined;
  size?: ButtonSize | undefined;
  trailingIcon?: IconComponent | undefined;
};

type IconLinkProps = { href: string; icon: IconComponent; label: string };

type PendingAvatarTriggerProps = { avatarText: string; label: string; onPress: () => void };

type PendingSelectorTriggerProps = { label: string; onPress: () => void };

type SelectorFaceProps = { label: string };

type IconButtonProps = {
  badge?: string | null | undefined;
  icon: IconComponent;
  isBusy?: boolean | undefined;
  isDanger?: boolean | undefined;
  isExample?: boolean | undefined;
  isPressed?: boolean | undefined;
  label: string;
  onClick?: (() => unknown) | undefined;
  shape: IconButtonShape;
  tooltip?: string | undefined;
};

type ButtonLinkProps = {
  children: ReactNode;
  href: string;
  icon?: IconComponent | undefined;
  label?: string | undefined;
  look?: ButtonLook | undefined;
  onClick?: (() => unknown) | undefined;
  size?: ButtonSize | undefined;
  trailingIcon?: IconComponent | undefined;
};

type ToggleButtonProps = {
  children: ReactNode;
  isPressed: boolean;
  look: ToggleLook;
  onClick: () => void;
};

type ZoomButtonProps = { children: ReactNode; label: string; onClick: () => void };
