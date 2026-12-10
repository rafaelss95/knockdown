import type { ReactNode } from 'react';
import type { IconKind } from '#source/client/parts/icon.tsx';
import { Icon } from '#source/client/parts/icon.tsx';

export enum ButtonTone {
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
  ROUNDED = 'rounded',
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
      title={props.title}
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
    <button
      aria-busy={props.isBusy}
      aria-disabled={props.isExample === true ? 'true' : undefined}
      aria-label={props.label}
      aria-pressed={props.isPressed}
      className={props.shape === IconButtonShape.PILL ? 'icon-pill' : 'icon-action'}
      data-example={props.isExample === true ? 'true' : undefined}
      data-shape={props.shape === IconButtonShape.SQUARE ? 'square' : undefined}
      onClick={() => props.onClick?.()}
      title={props.title}
      type="button"
    >
      <Icon kind={props.icon} />
    </button>
  );
}

function ButtonContent(props: ButtonContentProps): ReactNode {
  return (
    <>
      {props.icon ? <Icon kind={props.icon} /> : null}
      {props.children}
      {props.trailingIcon ? <Icon kind={props.trailingIcon} /> : null}
    </>
  );
}

function buttonClass(tone: ButtonTone): string {
  switch (tone) {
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
  title?: string | undefined;
  tone?: ButtonTone | undefined;
  trailingIcon?: IconKind | undefined;
};

type IconButtonProps = {
  icon: IconKind;
  isBusy?: boolean | undefined;
  isExample?: boolean | undefined;
  isPressed?: boolean | undefined;
  label: string;
  onClick?: (() => unknown) | undefined;
  shape: IconButtonShape;
  title?: string | undefined;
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
