import type { PointerEvent, ReactNode, RefObject } from 'react';
import { useState } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import { useIsFormBusy } from '#source/client/design-system/form-scope';
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  GripIcon,
  IconTone,
} from '#source/client/design-system/icon';
import { Tooltip } from '#source/client/design-system/tooltip';
import { Text, TextSize, TextTone, TextWeight } from '#source/client/design-system/typography';
import '#source/client/design-system/button.css';
import '#source/client/design-system/icon.css';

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
      className={buttonClass(props.tone ?? ButtonTone.PRIMARY)}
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
      className="filter-button"
      data-state={props.isActive ? 'active' : undefined}
      onClick={() => props.onClick()}
      type="button"
    >
      {props.children}
    </button>
  );
}

export function RowButton(props: RowButtonProps): ReactNode {
  return (
    <button className="row-button" onClick={() => props.onClick()} type="button">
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
      void result.finally(() => setIsPending(false));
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
        <props.trailingIcon tone={IconTone.SOFT} />
      ) : (
        <Text size={TextSize.TINY} tone={TextTone.HIGHLIGHT}>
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
        onClick={() => props.onClick()}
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
        onClick={() => pending.click()}
        type="button"
      >
        {isBusy ? <span aria-hidden="true" className="button-spinner" /> : <props.icon />}
        {props.badge == null ? null : (
          <span aria-hidden="true" className="icon-badge">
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
      onClick={() => props.onClick()}
      type="button"
    >
      {props.children}
    </button>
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

type ButtonLook = { readonly className: string; readonly size: string | null };

type ChipButtonProps = {
  readonly children: ReactNode;
  readonly isActive: boolean;
  readonly isExpanded: boolean;
  readonly onClick: () => void;
};

type PendingClick = { readonly click: () => void; readonly isPending: boolean };

type RowButtonProps = {
  readonly icon: IconComponent;
  readonly label: string;
  readonly note?: string | undefined;
  readonly onClick: () => void;
};

type RowLinkProps = { readonly href: string; readonly icon: IconComponent; readonly label: string };

type RowContentProps = {
  readonly icon: IconComponent;
  readonly label: string;
  readonly note?: string | undefined;
  readonly trailingIcon: IconComponent;
};

type HandleButtonProps = {
  readonly isExpanded: boolean;
  readonly label: string;
  readonly onClick: () => void;
  readonly onPointerDown: (event: PointerEvent<HTMLButtonElement>) => void;
  readonly ref: RefObject<HTMLButtonElement | null>;
  readonly tooltip: string;
};

type ButtonContentProps = {
  readonly children: ReactNode;
  readonly icon?: IconComponent | undefined;
  readonly trailingIcon?: IconComponent | undefined;
};

type ButtonFaceProps = {
  readonly children: ReactNode;
  readonly icon?: IconComponent | undefined;
  readonly label?: string | undefined;
  readonly onClick?: (() => unknown) | undefined;
  readonly size?: ButtonSize | undefined;
  readonly tone?: ButtonTone | undefined;
  readonly trailingIcon?: IconComponent | undefined;
};

type ButtonProps = ButtonFaceProps & ButtonStateProps;

type ButtonStateProps = {
  readonly disabledReason?: string | undefined;
  readonly isBusy?: boolean | undefined;
  readonly isExample?: boolean | undefined;
  readonly isExpanded?: boolean | undefined;
  readonly isPressed?: boolean | undefined;
  readonly isSubmit?: boolean | undefined;
};

type IconLinkProps = {
  readonly href: string;
  readonly icon: IconComponent;
  readonly label: string;
};

type IconButtonProps = {
  readonly badge?: string | null | undefined;
  readonly icon: IconComponent;
  readonly isBusy?: boolean | undefined;
  readonly isDanger?: boolean | undefined;
  readonly isExample?: boolean | undefined;
  readonly isPressed?: boolean | undefined;
  readonly label: string;
  readonly onClick?: (() => unknown) | undefined;
  readonly shape: IconButtonShape;
  readonly tooltip?: string | undefined;
};

type ButtonLinkProps = ButtonFaceProps & LinkTarget;

type ToggleButtonProps = {
  readonly children: ReactNode;
  readonly isPressed: boolean;
  readonly look: ToggleLook;
  readonly onClick: () => void;
};

type ZoomButtonProps = {
  readonly children: ReactNode;
  readonly label: string;
  readonly onClick: () => void;
};

type LinkTarget = { readonly href: string };
