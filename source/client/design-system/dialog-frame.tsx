import type { ReactNode } from 'react';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { Drawer } from '@base-ui/react/drawer';
import { useRef, useState } from 'react';
import type { ButtonSize, ButtonTone } from '#source/client/design-system/button';
import type { IconComponent } from '#source/client/design-system/icon';
import type { TriggerRow } from '#source/client/design-system/trigger-row';
import { ButtonContent, buttonLook } from '#source/client/design-system/button';
import { designText } from '#source/client/design-system/design-text';
import {
  DialogBody,
  DialogPopupContext,
  firstField,
  useDialogOpen,
} from '#source/client/design-system/dialog-route';
import { DialogLock } from '#source/client/design-system/form-scope';
import { CloseIcon } from '#source/client/design-system/icon';
import { Tooltip } from '#source/client/design-system/tooltip';
import { TriggerRowContent } from '#source/client/design-system/trigger-row';
import { Paragraph } from '#source/client/design-system/typography';
import { useSmallScreen } from '#source/client/design-system/view-preference';
import '#source/client/design-system/button.css';
import '#source/client/design-system/dialog.css';

export function DialogFrame(props: DialogFrameProps): ReactNode {
  const open = useDialogOpen({
    isOpen: props.isOpen,
    onOpenChange: props.onOpenChange,
    route: props.route,
  });
  const { isOpen } = open;
  const [isLocked, setIsLocked] = useState(false);
  const isSmallScreen = useSmallScreen();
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
    if (!isNowOpen && isLocked) {
      return;
    }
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
      isSmallScreen={isSmallScreen}
      title={props.title}
    >
      <DialogLock value={setIsLocked}>
        <DialogBody>
          {typeof props.children === 'function' ? props.children(close) : props.children}
        </DialogBody>
      </DialogLock>
    </DialogPopup>
  );
  const triggerIcon =
    props.isTriggerIconOnly === true && props.triggerIcon != null
      ? { icon: props.triggerIcon }
      : null;
  const { triggerLabel } = props;
  if (triggerLabel == null) {
    return isSmallScreen ? (
      <Drawer.Root onOpenChange={requestOpen} open={isOpen} swipeDirection="down">
        {popup}
      </Drawer.Root>
    ) : (
      <BaseDialog.Root onOpenChange={requestOpen} open={isOpen}>
        {popup}
      </BaseDialog.Root>
    );
  }
  if (isSmallScreen) {
    const trigger =
      triggerIcon == null ? (
        <Drawer.Trigger className={look.className} data-size={look.size}>
          {label}
        </Drawer.Trigger>
      ) : (
        <Tooltip label={triggerLabel}>
          <Drawer.Trigger aria-label={triggerLabel} className="icon-action">
            <triggerIcon.icon />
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
    triggerIcon == null ? (
      <BaseDialog.Trigger className={look.className} data-size={look.size}>
        {label}
      </BaseDialog.Trigger>
    ) : (
      <Tooltip label={triggerLabel}>
        <BaseDialog.Trigger aria-label={triggerLabel} className="icon-action">
          <triggerIcon.icon />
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

function DialogPopup(props: DialogPopupProps): ReactNode {
  const popupReference = useRef<HTMLDivElement>(null);
  const body = (
    <DialogPopupContext value={popupReference}>
      {props.description == null ? null : (
        <div className="dialog-description">
          <Paragraph>{props.description}</Paragraph>
        </div>
      )}
      <div className="dialog-body">{props.children}</div>
    </DialogPopupContext>
  );
  if (props.isSmallScreen) {
    return (
      <Drawer.Portal>
        <Drawer.Backdrop className="dialog-backdrop" />
        <Drawer.Viewport className="dialog-viewport">
          <Drawer.Popup
            className="dialog"
            initialFocus={() => firstField(popupReference.current) ?? popupReference.current}
            ref={popupReference}
          >
            <header className="dialog-head">
              <Drawer.Title className="dialog-title">{props.title}</Drawer.Title>
              {props.headAction}
              {props.isCloseShown ? (
                <Tooltip label={designText().close}>
                  <Drawer.Close aria-label={designText().close} className="dialog-close">
                    <CloseIcon />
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
        <BaseDialog.Popup
          className="dialog"
          initialFocus={() => firstField(popupReference.current) ?? popupReference.current}
          ref={popupReference}
        >
          <header className="dialog-head">
            <BaseDialog.Title className="dialog-title">{props.title}</BaseDialog.Title>
            {props.headAction}
            {props.isCloseShown ? (
              <Tooltip label={designText().close}>
                <BaseDialog.Close aria-label={designText().close} className="dialog-close">
                  <CloseIcon />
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

function triggerLook(props: DialogFrameProps): TriggerLook {
  if (props.triggerRow != null) {
    return { className: 'row-trigger', size: null };
  }
  return buttonLook(props.triggerTone, props.triggerSize);
}

export type DialogFrameProps = {
  readonly children: ReactNode | ((close: () => void) => ReactNode);
  readonly description?: string | undefined;
  readonly headAction?: ReactNode;
  readonly isCloseBlocked?: boolean | undefined;
  readonly isCloseShown?: boolean | undefined;
  readonly isOpen?: boolean | undefined;
  readonly isTriggerIconOnly?: boolean | undefined;
  readonly onBlockedClose?: (() => void) | undefined;
  readonly onClose?: (() => void) | undefined;
  readonly onOpenChange?: ((isOpen: boolean) => void) | undefined;
  readonly route: string | null;
  readonly title: string;
  readonly triggerIcon?: IconComponent | undefined;
  readonly triggerLabel?: string | undefined;
  readonly triggerRow?: TriggerRow | undefined;
  readonly triggerSize?: ButtonSize | undefined;
  readonly triggerTone?: ButtonTone | undefined;
};

type DialogPopupProps = {
  readonly children: ReactNode;
  readonly description?: string | undefined;
  readonly headAction?: ReactNode;
  readonly isCloseShown: boolean;
  readonly isSmallScreen: boolean;
  readonly title: string;
};

type TriggerLook = { readonly className: string; readonly size: string | null };
