import type { ReactNode, SubmitEvent } from 'react';
import { Drawer } from '@base-ui/react/drawer';
import { useRef } from 'react';
import { designText } from '#source/client/design-system/design-text';
import {
  DialogBody,
  DialogPopupContext,
  firstField,
} from '#source/client/design-system/dialog-body';
import { Form, FormLook } from '#source/client/design-system/form';
import { CloseIcon } from '#source/client/design-system/icon';
import { Tooltip } from '#source/client/design-system/tooltip';
import '#source/client/design-system/dialog.css';
import { useSmallScreen } from '#source/client/design-system/view-preference';
import { useWindowOpen } from '#source/client/design-system/window-route';

export enum SheetSide {
  LEFT = 'left',
  RIGHT = 'right',
}

export function Sheet(props: SheetProps): ReactNode {
  const sheetReference = useRef<HTMLDivElement>(null);
  const isSmallScreen = useSmallScreen();
  const side = props.side ?? SheetSide.RIGHT;
  const open = useWindowOpen({
    isOpen: props.isOpen,
    onOpenChange: props.onOpenChange,
    route: props.route,
  });
  return (
    <Drawer.Root
      onOpenChange={props.onOpenChange}
      open={open.isOpen}
      swipeDirection={isSmallScreen ? 'down' : side}
    >
      <Drawer.Portal>
        <Drawer.Backdrop className="sheet-backdrop" />
        <Drawer.Viewport className="sheet-viewport" data-side={side}>
          <Drawer.Popup
            className="side-sheet"
            data-layout={props.hasFooter === true ? 'footer' : undefined}
            data-side={side}
            initialFocus={() => firstField(sheetReference.current) ?? sheetReference.current}
            ref={sheetReference}
          >
            <header className="dialog-head">
              <Drawer.Title className="dialog-title">{props.title}</Drawer.Title>
              {props.headAction}
              {props.isCloseShown === false ? null : (
                <Tooltip label={designText().close}>
                  <Drawer.Close aria-label={designText().close} className="dialog-close">
                    <CloseIcon />
                  </Drawer.Close>
                </Tooltip>
              )}
            </header>
            <Drawer.Content className="sheet-content">
              <DialogPopupContext value={sheetReference}>
                <DialogBody>{props.children}</DialogBody>
              </DialogPopupContext>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

export function SheetForm(props: SheetFormProps): ReactNode {
  return (
    <Form look={FormLook.SHEET} onSubmit={props.onSubmit}>
      <div className="sheet-form-fields">{props.children}</div>
      <div className="dialog-actions sheet-form-actions">{props.actions}</div>
    </Form>
  );
}

type SheetFormProps = {
  actions: ReactNode;
  children: ReactNode;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
};

type SheetProps = {
  children: ReactNode;
  hasFooter?: boolean | undefined;
  headAction?: ReactNode;
  isCloseShown?: boolean | undefined;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  route: string;
  side?: SheetSide | undefined;
  title: string;
};
