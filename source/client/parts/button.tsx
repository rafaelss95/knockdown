import type { ReactNode } from 'react';
import type { IconKind } from '#source/client/parts/icon.tsx';
import { Icon } from '#source/client/parts/icon.tsx';
import { Tooltip } from '#source/client/parts/tooltip.tsx';

export enum ButtonTone {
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
  return (
    <button
      aria-busy={props.isBusy}
      aria-disabled={props.isExample === true ? 'true' : undefined}
      aria-label={props.label}
      aria-pressed={props.isPressed}
      className={buttonClass(props.tone ?? ButtonTone.PRIMARY)}
      data-example={props.isExample === true ? 'true' : undefined}
      data-size={sizeOf(props.size)}
      disabled={props.isDisabled}
      onClick={() => props.onClick?.()}
      type={props.isSubmit === true ? ButtonType.SUBMIT : ButtonType.BUTTON}
    >
      <ButtonContent icon={props.icon} trailingIcon={props.trailingIcon}>
        {props.children}
      </ButtonContent>
    </button>
  );
}

export function ButtonLink(props: ButtonLinkProps): ReactNode {
  return (
    <a
      aria-label={props.label}
      className={buttonClass(props.tone ?? ButtonTone.PRIMARY)}
      data-size={sizeOf(props.size)}
      href={props.href}
      onClick={() => props.onClick?.()}
    >
      <ButtonContent icon={props.icon} trailingIcon={props.trailingIcon}>
        {props.children}
      </ButtonContent>
    </a>
  );
}

export function IconButton(props: IconButtonProps): ReactNode {
  return (
    <Tooltip label={props.tooltip ?? props.label}>
      <button
        aria-busy={props.isBusy}
        aria-disabled={props.isExample === true ? 'true' : undefined}
        aria-label={props.label}
        aria-pressed={props.isPressed}
        className={props.shape === IconButtonShape.PILL ? 'icon-pill' : 'icon-action'}
        data-example={props.isExample === true ? 'true' : undefined}
        data-shape={props.shape === IconButtonShape.SQUARE ? 'square' : undefined}
        onClick={() => props.onClick?.()}
        type="button"
      >
        <Icon kind={props.icon} />
      </button>
    </Tooltip>
  );
}

export function IconLink(props: IconLinkProps): ReactNode {
  return (
    <Tooltip label={props.label}>
      <a aria-label={props.label} className="icon-action" href={props.href}>
        <Icon kind={props.icon} />
      </a>
    </Tooltip>
  );
}

export function ButtonContent(props: ButtonContentProps): ReactNode {
  return (
    <>
      {props.icon ? <Icon kind={props.icon} /> : null}
      {props.children}
      {props.trailingIcon ? <Icon kind={props.trailingIcon} /> : null}
    </>
  );
}

export function buttonLook(tone: ButtonTone | undefined, size: ButtonSize | undefined): ButtonLook {
  return { className: buttonClass(tone ?? ButtonTone.SECONDARY), size: sizeOf(size) };
}

function buttonClass(tone: ButtonTone): string {
  switch (tone) {
    case ButtonTone.DANGER:
      return 'button button-danger';
    case ButtonTone.PRIMARY:
      return 'button';
    case ButtonTone.SECONDARY:
      return 'button button-quiet';
    case ButtonTone.TEXT:
      return 'text-link';
  }
}

function sizeOf(size: ButtonSize | undefined): string | null {
  return size == null || size === ButtonSize.COMPACT ? null : size;
}

type ButtonLook = {
  className: string;
  size: string | null;
};

type ButtonContentProps = {
  children: ReactNode;
  icon?: IconKind | undefined;
  trailingIcon?: IconKind | undefined;
};

type ButtonProps = {
  children: ReactNode;
  icon?: IconKind | undefined;
  isBusy?: boolean | undefined;
  isDisabled?: boolean | undefined;
  isExample?: boolean | undefined;
  isPressed?: boolean | undefined;
  isSubmit?: boolean | undefined;
  label?: string | undefined;
  onClick?: (() => unknown) | undefined;
  size?: ButtonSize | undefined;
  tone?: ButtonTone | undefined;
  trailingIcon?: IconKind | undefined;
};

type IconLinkProps = {
  href: string;
  icon: IconKind;
  label: string;
};

type IconButtonProps = {
  icon: IconKind;
  isBusy?: boolean | undefined;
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
  icon?: IconKind | undefined;
  label?: string | undefined;
  onClick?: (() => unknown) | undefined;
  size?: ButtonSize | undefined;
  tone?: ButtonTone | undefined;
  trailingIcon?: IconKind | undefined;
};
