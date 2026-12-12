import type { ReactNode, SubmitEvent, SyntheticEvent } from 'react';
import { Drawer } from '@base-ui/react/drawer';
import { useContext, useEffect, useRef, useState } from 'react';
import type { DialogFrameProps } from '#source/client/design-system/dialog-frame';
import { Button, ButtonLook } from '#source/client/design-system/button';
import { designText } from '#source/client/design-system/design-text';
import { DialogFrame } from '#source/client/design-system/dialog-frame';
import {
  DialogBody,
  DialogPopupContext,
  firstField,
  useDialogOpen,
} from '#source/client/design-system/dialog-route';
import { Form, FormLook } from '#source/client/design-system/form';
import { FormEdit } from '#source/client/design-system/form-edit';
import { DialogLock, useIsFormBusy } from '#source/client/design-system/form-scope';
import { CloseIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/dialog.css';
import { Emphasis } from '#source/client/design-system/tone';
import { Tooltip } from '#source/client/design-system/tooltip';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import { useSmallScreen } from '#source/client/design-system/view-preference';

export const Dialog: (props: DialogProps) => ReactNode = DialogFrame;

function DialogFormRoot(props: DialogFormProps): ReactNode {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitting = useRef(false);
  const lock = useContext(DialogLock);
  const isBusy = isSubmitting || props.isBusy === true;
  useEffect(() => {
    lock?.(isBusy);
  }, [isBusy, lock]);
  const edit = (event: SyntheticEvent<HTMLFormElement>): void => {
    const { target } = event;
    if (target instanceof Node && event.currentTarget.contains(target)) {
      props.onEdit?.();
    }
  };
  const submit = async (event: SubmitEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    event.stopPropagation();
    if (submitting.current) {
      return;
    }
    submitting.current = true;
    setIsSubmitting(true);
    try {
      await props.onSubmit(event);
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  };
  return (
    <Form isBusy={isBusy} look={FormLook.DIALOG} onEdit={edit} onSubmit={submit}>
      <FormEdit value={props.onEdit ?? null}>
        <div className="dialog-scroll" inert={isBusy}>
          {props.children}
        </div>
      </FormEdit>
      <div className="dialog-footer">
        {props.note == null ? null : (
          <div className="dialog-note">
            <Paragraph size={TextSize.SMALL} tone={Emphasis.FAINT}>
              {props.note}
            </Paragraph>
          </div>
        )}
        <div className="dialog-actions">{props.actions}</div>
      </div>
    </Form>
  );
}

function DialogCancel(props: DialogCancelProps): ReactNode {
  const isBusy = useIsFormBusy();
  return (
    <Button
      disabledReason={isBusy ? designText().wait : undefined}
      look={ButtonLook.SECONDARY}
      onClick={props.onClick}
    >
      {designText().cancel}
    </Button>
  );
}

function DialogActions(props: DialogActionsProps): ReactNode {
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

export enum SheetSide {
  LEFT = 'left',
  RIGHT = 'right',
}

export function Sheet(props: SheetProps): ReactNode {
  const sheetReference = useRef<HTMLDivElement>(null);
  const isSmallScreen = useSmallScreen();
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

export const DialogForm = {
  Actions: DialogActions,
  Cancel: DialogCancel,
  Root: DialogFormRoot,
} as const;

type DialogProps = DialogFrameProps & RequiredRoute;

type DialogCancelProps = { onClick: () => void };

type DialogFormProps = {
  actions: ReactNode;
  children: ReactNode;
  isBusy?: boolean | undefined;
  note?: string | undefined;
  onEdit?: (() => void) | undefined;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => Promise<unknown> | void;
};

type DialogActionsProps = { children: ReactNode };

type RequiredRoute = { route: string };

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
