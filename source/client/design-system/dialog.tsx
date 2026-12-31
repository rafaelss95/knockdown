import type { ReactNode } from 'react';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { Drawer } from '@base-ui/react/drawer';
import { useRef, useState } from 'react';
import type { ButtonClasses, ButtonLook, ButtonSize } from '#source/client/design-system/button';
import type { IconComponent } from '#source/client/design-system/icon';
import type { TriggerRow } from '#source/client/design-system/trigger-row';
import type { WindowOpen } from '#source/client/design-system/window-route';
import { ButtonContent, buttonClasses } from '#source/client/design-system/button';
import { designText } from '#source/client/design-system/design-text';
import {
  DialogBody,
  DialogPopupContext,
  firstField,
} from '#source/client/design-system/dialog-body';
import { DialogLock } from '#source/client/design-system/form-scope';
import { CloseIcon } from '#source/client/design-system/icon';
import { Tooltip } from '#source/client/design-system/tooltip';
import { TriggerRowContent } from '#source/client/design-system/trigger-row';
import { Paragraph } from '#source/client/design-system/typography';
import { useSmallScreen } from '#source/client/design-system/view-preference';
import { useWindowOpen } from '#source/client/design-system/window-route';
import '#source/client/design-system/button.css';
import '#source/client/design-system/dialog.css';

export function Dialog(props: DialogProps): ReactNode {
  const open = useWindowOpen({
    isOpen: props.isOpen,
    onOpenChange: props.onOpenChange,
    route: props.route,
  });
  const [isLocked, setIsLocked] = useState(false);
  const isSmallScreen = useSmallScreen();
  const { close, requestOpen } = frameActions(props, open, isLocked);
  const content = (
    <>
      {props.triggerLabel == null ? null : (
        <FrameTrigger frame={props} isSmallScreen={isSmallScreen} label={props.triggerLabel} />
      )}
      <DialogPopup
        description={props.description}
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
    </>
  );
  return isSmallScreen ? (
    <Drawer.Root onOpenChange={requestOpen} open={open.isOpen} swipeDirection="down">
      {content}
    </Drawer.Root>
  ) : (
    <BaseDialog.Root onOpenChange={requestOpen} open={open.isOpen}>
      {content}
    </BaseDialog.Root>
  );
}

function frameActions(frame: DialogProps, open: WindowOpen, isLocked: boolean): FrameActions {
  const changeOpen = (isNowOpen: boolean): void => {
    open.setOpen(isNowOpen);
    frame.onOpenChange?.(isNowOpen);
    if (!isNowOpen) {
      frame.onClose?.();
    }
  };
  return {
    close: (): void => {
      changeOpen(false);
    },
    requestOpen: (isNowOpen): void => {
      if (!isNowOpen && isLocked) {
        return;
      }
      if (!isNowOpen && frame.isCloseBlocked === true) {
        frame.onBlockedClose?.();
        return;
      }
      changeOpen(isNowOpen);
    },
  };
}

function FrameTrigger({ frame, isSmallScreen, label }: FrameTriggerProps): ReactNode {
  const Trigger = isSmallScreen ? Drawer.Trigger : BaseDialog.Trigger;
  if (frame.isTriggerIconOnly === true && frame.triggerIcon != null) {
    return (
      <Tooltip label={label}>
        <Trigger aria-label={label} className="icon-action">
          <frame.triggerIcon />
        </Trigger>
      </Tooltip>
    );
  }
  const look = triggerLook(frame);
  return (
    <Trigger className={look.className} data-size={look.size}>
      {frame.triggerRow == null ? (
        <ButtonContent icon={frame.triggerIcon}>{label}</ButtonContent>
      ) : (
        <TriggerRowContent row={frame.triggerRow} />
      )}
    </Trigger>
  );
}

function DialogPopup(props: DialogPopupProps): ReactNode {
  const popupReference = useRef<HTMLDivElement>(null);
  const { Backdrop, Popup, Portal, Viewport } = props.isSmallScreen ? Drawer : BaseDialog;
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
  return (
    <Portal>
      <Backdrop className="dialog-backdrop" />
      <Viewport className="dialog-viewport">
        <Popup
          className="dialog"
          initialFocus={() => firstField(popupReference.current) ?? popupReference.current}
          ref={popupReference}
        >
          <DialogHead
            isCloseShown={props.isCloseShown}
            isSmallScreen={props.isSmallScreen}
            title={props.title}
          />
          {props.isSmallScreen ? (
            <Drawer.Content className="dialog-content">{body}</Drawer.Content>
          ) : (
            body
          )}
        </Popup>
      </Viewport>
    </Portal>
  );
}

function DialogHead(props: DialogHeadProps): ReactNode {
  const { Close, Title } = props.isSmallScreen ? Drawer : BaseDialog;
  return (
    <header className="dialog-head">
      <Title className="dialog-title">{props.title}</Title>
      {props.isCloseShown ? (
        <Tooltip label={designText().close}>
          <Close aria-label={designText().close} className="dialog-close">
            <CloseIcon />
          </Close>
        </Tooltip>
      ) : null}
    </header>
  );
}

function triggerLook(props: DialogProps): ButtonClasses {
  if (props.triggerRow != null) {
    return { className: 'row-trigger', size: null };
  }
  return buttonClasses(props.triggerLook, props.triggerSize);
}

type DialogHeadProps = { isCloseShown: boolean; isSmallScreen: boolean; title: string };

type DialogPopupProps = {
  children: ReactNode;
  description?: string | undefined;
  isCloseShown: boolean;
  isSmallScreen: boolean;
  title: string;
};

export type DialogProps = {
  children: ReactNode | ((close: () => void) => ReactNode);
  description?: string | undefined;
  isCloseBlocked?: boolean | undefined;
  isCloseShown?: boolean | undefined;
  isOpen?: boolean | undefined;
  isTriggerIconOnly?: boolean | undefined;
  onBlockedClose?: (() => void) | undefined;
  onClose?: (() => void) | undefined;
  onOpenChange?: ((isOpen: boolean) => void) | undefined;
  route: string;
  title: string;
  triggerIcon?: IconComponent | undefined;
  triggerLabel?: string | undefined;
  triggerLook?: ButtonLook | undefined;
  triggerRow?: TriggerRow | undefined;
  triggerSize?: ButtonSize | undefined;
};

type FrameActions = { close: () => void; requestOpen: (isOpen: boolean) => void };

type FrameTriggerProps = { frame: DialogProps; isSmallScreen: boolean; label: string };
