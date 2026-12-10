import type { JSX } from '@solidjs/web';
import { Show } from 'solid-js';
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

enum PseudoBoolean {
  FALSE = 'false',
  TRUE = 'true',
}

enum ButtonType {
  BUTTON = 'button',
  SUBMIT = 'submit',
}

export function Button(props: ButtonProps): JSX.Element {
  return (
    <button
      aria-busy={pseudoBoolean(props.isBusy)}
      aria-disabled={props.isExample === true ? 'true' : undefined}
      aria-label={props.label}
      aria-pressed={pseudoBoolean(props.isPressed)}
      class={buttonClass(props.tone ?? ButtonTone.PRIMARY)}
      data-example={props.isExample === true ? 'true' : undefined}
      data-size={sizeOf(props.size)}
      disabled={props.isDisabled}
      onClick={() => props.onClick?.()}
      title={props.title}
      type={props.type ?? ButtonType.BUTTON}
    >
      <ButtonContent icon={props.icon} trailingIcon={props.trailingIcon}>
        {props.children}
      </ButtonContent>
    </button>
  );
}

export function ButtonLink(props: ButtonLinkProps): JSX.Element {
  return (
    <a
      aria-label={props.label}
      class={buttonClass(props.tone ?? ButtonTone.PRIMARY)}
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

export function IconButton(props: IconButtonProps): JSX.Element {
  return (
    <button
      aria-busy={pseudoBoolean(props.isBusy)}
      aria-disabled={props.isExample === true ? 'true' : undefined}
      aria-label={props.label}
      aria-pressed={pseudoBoolean(props.isPressed)}
      class={props.shape === IconButtonShape.PILL ? 'icon-pill' : 'icon-action'}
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

function ButtonContent(props: ButtonContentProps): JSX.Element {
  return (
    <>
      <Show when={props.icon}>{(kind) => <Icon kind={kind()} />}</Show>
      {props.children}
      <Show when={props.trailingIcon}>{(kind) => <Icon kind={kind()} />}</Show>
    </>
  );
}

function pseudoBoolean(value: boolean | undefined): PseudoBoolean | false {
  if (value == null) {
    return false;
  }
  return value ? PseudoBoolean.TRUE : PseudoBoolean.FALSE;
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
  children: JSX.Element;
  icon?: IconKind | undefined;
  trailingIcon?: IconKind | undefined;
};

type ButtonProps = {
  children: JSX.Element;
  icon?: IconKind;
  isBusy?: boolean;
  isDisabled?: boolean;
  isExample?: boolean;
  isPressed?: boolean;
  label?: string;
  onClick?: () => void;
  size?: ButtonSize;
  title?: string;
  tone?: ButtonTone;
  trailingIcon?: IconKind;
  type?: ButtonType;
};

type IconButtonProps = {
  icon: IconKind;
  isBusy?: boolean;
  isExample?: boolean;
  isPressed?: boolean;
  label: string;
  onClick?: () => void;
  shape: IconButtonShape;
  title?: string;
};

type ButtonLinkProps = {
  children: JSX.Element;
  href: string;
  icon?: IconKind;
  label?: string;
  onClick?: () => void;
  size?: ButtonSize;
  tone?: ButtonTone;
  trailingIcon?: IconKind;
};
