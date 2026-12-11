import type { FormEvent, ReactNode } from 'react';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { Drawer } from '@base-ui/react/drawer';
import type { ButtonSize, ButtonTone } from '#source/client/design-system/button';
import type { IconKind } from '#source/client/design-system/icon';
import type { TriggerRow } from '#source/client/design-system/trigger-row';
import { ButtonContent, buttonLook } from '#source/client/design-system/button';
import { designText } from '#source/client/design-system/design-text';
import { useDialogOpen } from '#source/client/design-system/dialog-route';
import { Form, FormLook } from '#source/client/design-system/form';
import { FormEdit } from '#source/client/design-system/form-edit';
import { Icon, IconKind as Icons } from '#source/client/design-system/icon';
import { Tooltip } from '#source/client/design-system/tooltip';
import { TriggerRowContent } from '#source/client/design-system/trigger-row';
import { Paragraph } from '#source/client/design-system/typography';
import { usePhoneScreen } from '#source/client/design-system/view-preference';

export function Dialog(props: DialogProps): ReactNode {
  const open = useDialogOpen({
    isOpen: props.isOpen,
    onOpenChange: props.onOpenChange,
    route: props.route,
  });
  const { isOpen } = open;
  const isPhone = usePhoneScreen();
  const look = triggerLook(props);
  const changeOpen = (isNowOpen: boolean): void => {
    open.setOpen(isNowOpen);
    props.onOpenChange?.(isNowOpen);
    if (!isNowOpen) {
      props.onClose?.();
    }
  };
  const close = (): void => {
    changeOpen(false);
  };
  const requestOpen = (isNowOpen: boolean): void => {
    if (!isNowOpen && props.isCloseBlocked === true) {
      props.onBlockedClose?.();
      return;
    }
    changeOpen(isNowOpen);
  };
  const label =
    props.triggerRow == null ? (
      <ButtonContent icon={props.triggerIcon}>{props.triggerLabel ?? ''}</ButtonContent>
    ) : (
      <TriggerRowContent row={props.triggerRow} />
    );
  const popup = (
    <DialogPopup
      description={props.description}
      headAction={props.headAction}
      isCloseShown={props.isCloseShown !== false}
      isPhone={isPhone}
      title={props.title}
    >
      {typeof props.children === 'function' ? props.children(close) : props.children}
    </DialogPopup>
  );
  const iconKind = props.isTriggerIconOnly === true ? (props.triggerIcon ?? null) : null;
  const { triggerLabel } = props;
  if (triggerLabel == null) {
    return isPhone ? (
      <Drawer.Root onOpenChange={requestOpen} open={isOpen} swipeDirection="down">
        {popup}
      </Drawer.Root>
    ) : (
      <BaseDialog.Root onOpenChange={requestOpen} open={isOpen}>
        {popup}
      </BaseDialog.Root>
    );
  }
  if (isPhone) {
    const trigger =
      iconKind == null ? (
        <Drawer.Trigger className={look.className} data-size={look.size}>
          {label}
        </Drawer.Trigger>
      ) : (
        <Tooltip label={triggerLabel}>
          <Drawer.Trigger aria-label={triggerLabel} className="icon-action">
            <Icon kind={iconKind} />
          </Drawer.Trigger>
        </Tooltip>
      );
    return (
      <Drawer.Root onOpenChange={requestOpen} open={isOpen} swipeDirection="down">
        {trigger}
        {popup}
      </Drawer.Root>
    );
  }
  const trigger =
    iconKind == null ? (
      <BaseDialog.Trigger className={look.className} data-size={look.size}>
        {label}
      </BaseDialog.Trigger>
    ) : (
      <Tooltip label={triggerLabel}>
        <BaseDialog.Trigger aria-label={triggerLabel} className="icon-action">
          <Icon kind={iconKind} />
        </BaseDialog.Trigger>
      </Tooltip>
    );
  return (
    <BaseDialog.Root onOpenChange={requestOpen} open={isOpen}>
      {trigger}
      {popup}
    </BaseDialog.Root>
  );
}

export function DialogForm(props: DialogFormProps): ReactNode {
  const edit = (event: FormEvent<HTMLFormElement>): void => {
    const { target } = event;
    if (target instanceof Node && event.currentTarget.contains(target)) {
      props.onEdit?.();
    }
  };
  return (
    <Form look={FormLook.DIALOG} onEdit={edit} onSubmit={props.onSubmit}>
      <FormEdit value={props.onEdit ?? null}>
        <div className="dialog-scroll">{props.children}</div>
      </FormEdit>
      <div className="dialog-actions">{props.actions}</div>
    </Form>
  );
}

export function DialogActions(props: DialogActionsProps): ReactNode {
  return <div className="dialog-actions">{props.children}</div>;
}

export function SheetForm(props: SheetFormProps): ReactNode {
  return (
    <Form look={FormLook.SHEET} onSubmit={props.onSubmit}>
      <div className="sheet-form-fields">{props.children}</div>
      <div className="dialog-actions sheet-form-actions">{props.actions}</div>
    </Form>
  );
}

function DialogPopup(props: DialogPopupProps): ReactNode {
  const body = (
    <>
      {props.description == null ? null : (
        <div className="dialog-description">
          <Paragraph>{props.description}</Paragraph>
        </div>
      )}
      <div className="dialog-body">{props.children}</div>
    </>
  );
  if (props.isPhone) {
    return (
      <Drawer.Portal>
        <Drawer.Backdrop className="dialog-backdrop" />
        <Drawer.Viewport className="dialog-viewport">
          <Drawer.Popup className="dialog">
            <header className="dialog-head">
              <Drawer.Title className="dialog-title">{props.title}</Drawer.Title>
              {props.headAction}
              {props.isCloseShown ? (
                <Tooltip label={designText().close}>
                  <Drawer.Close aria-label={designText().close} className="dialog-close">
                    <Icon kind={Icons.CLOSE} />
                  </Drawer.Close>
                </Tooltip>
              ) : null}
            </header>
            <Drawer.Content className="dialog-content">{body}</Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    );
  }
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop className="dialog-backdrop" />
      <BaseDialog.Viewport className="dialog-viewport">
        <BaseDialog.Popup className="dialog">
          <header className="dialog-head">
            <BaseDialog.Title className="dialog-title">{props.title}</BaseDialog.Title>
            {props.headAction}
            {props.isCloseShown ? (
              <Tooltip label={designText().close}>
                <BaseDialog.Close aria-label={designText().close} className="dialog-close">
                  <Icon kind={Icons.CLOSE} />
                </BaseDialog.Close>
              </Tooltip>
            ) : null}
          </header>
          {body}
        </BaseDialog.Popup>
      </BaseDialog.Viewport>
    </BaseDialog.Portal>
  );
}

function triggerLook(props: DialogProps): TriggerLook {
  if (props.triggerRow != null) {
    return { className: 'row-trigger', size: null };
  }
  return buttonLook(props.triggerTone, props.triggerSize);
}

export enum SheetSide {
  LEFT = 'left',
  RIGHT = 'right',
}

export function Sheet(props: SheetProps): ReactNode {
  const isPhone = usePhoneScreen();
  const side = props.side ?? SheetSide.RIGHT;
  const open = useDialogOpen({
    isOpen: props.isOpen,
    onOpenChange: props.onOpenChange,
    route: props.route,
  });
  return (
    <Drawer.Root
      onOpenChange={props.onOpenChange}
      open={open.isOpen}
      swipeDirection={isPhone ? 'down' : side}
    >
      <Drawer.Portal>
        <Drawer.Backdrop className="sheet-backdrop" />
        <Drawer.Viewport className="sheet-viewport" data-side={side}>
          <Drawer.Popup
            className="side-sheet"
            data-layout={props.hasFooter === true ? 'footer' : undefined}
            data-side={side}
          >
            <header className="dialog-head">
              <Drawer.Title className="dialog-title">{props.title}</Drawer.Title>
              {props.headAction}
              {props.isCloseShown === false ? null : (
                <Tooltip label={designText().close}>
                  <Drawer.Close aria-label={designText().close} className="dialog-close">
                    <Icon kind={Icons.CLOSE} />
                  </Drawer.Close>
                </Tooltip>
              )}
            </header>
            <Drawer.Content className="sheet-content">{props.children}</Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

type DialogPopupProps = {
  children: ReactNode;
  description?: string | undefined;
  headAction?: ReactNode;
  isCloseShown: boolean;
  isPhone: boolean;
  title: string;
};

type DialogProps = {
  children: ReactNode | ((close: () => void) => ReactNode);
  description?: string | undefined;
  headAction?: ReactNode;
  isCloseBlocked?: boolean | undefined;
  isCloseShown?: boolean | undefined;
  isOpen?: boolean | undefined;
  isTriggerIconOnly?: boolean | undefined;
  onBlockedClose?: (() => void) | undefined;
  onClose?: (() => void) | undefined;
  onOpenChange?: ((isOpen: boolean) => void) | undefined;
  route: string | null;
  title: string;
  triggerIcon?: IconKind | undefined;
  triggerLabel?: string | undefined;
  triggerRow?: TriggerRow | undefined;
  triggerSize?: ButtonSize | undefined;
  triggerTone?: ButtonTone | undefined;
};

type DialogFormProps = {
  actions: ReactNode;
  children: ReactNode;
  onEdit?: (() => void) | undefined;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

type DialogActionsProps = {
  children: ReactNode;
};

type SheetFormProps = {
  actions: ReactNode;
  children: ReactNode;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

type SheetProps = {
  children: ReactNode;
  hasFooter?: boolean | undefined;
  headAction?: ReactNode;
  isCloseShown?: boolean | undefined;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  route: string | null;
  side?: SheetSide | undefined;
  title: string;
};

type TriggerLook = {
  className: string;
  size: string | null;
};
