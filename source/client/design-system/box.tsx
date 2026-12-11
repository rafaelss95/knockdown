import type { ReactNode } from 'react';
import { createElement } from 'react';

export enum BoxElement {
  ASIDE = 'aside',
  DIV = 'div',
  HEADER = 'header',
  NAVIGATION = 'nav',
  SECTION = 'section',
  SPAN = 'span',
}

export enum BoxLook {
  ACCENT = 'accent',
  ACCORDION_BODY = 'accordion-body',
  BREADCRUMB = 'breadcrumb',
  CALLOUT = 'callout',
  CENTERED = 'centered',
  COLLAPSIBLE_BODY = 'collapsible-body',
  COLUMNS = 'columns',
  COLUMNS_MAIN = 'columns-main',
  COLUMNS_SIDE = 'columns-side',
  CONFIRM = 'confirm',
  DIALOG_ACTIONS = 'dialog-actions',
  DIALOG_BODY = 'dialog-body',
  DIALOG_DESCRIPTION = 'dialog-description',
  DIALOG_HEAD = 'dialog-head',
  DIALOG_SCROLL = 'dialog-scroll',
  EMPTY = 'empty',
  EMPTY_ACTIONS = 'empty-actions',
  FIELD_ROW = 'field-row',
  FORM_SECTION = 'form-section',
  GROUP_ITEMS = 'group-items',
  MARK = 'mark',
  MENU_LABEL = 'menu-label',
  ROW_ACTIONS = 'row-actions',
  SEGMENTED = 'segmented',
  SHEET_ACTIONS = 'sheet-actions',
  SHEET_FIELDS = 'sheet-fields',
  STATE = 'state',
  STRIP = 'strip',
  TOOLBAR = 'toolbar',
  TRIGGER_TITLE = 'trigger-title',
  TRIGGER_VALUE = 'trigger-value',
  VALUE = 'value',
}

export enum BoxTone {
  ACTION = 'action',
  DANGER = 'danger',
  NEUTRAL = 'neutral',
  SUCCESS = 'success',
  WARNING = 'warning',
}

export function Box(props: BoxProps): ReactNode {
  return createElement(
    props.element ?? BoxElement.DIV,
    {
      'aria-label': props.label,
      'aria-labelledby': props.labelledBy,
      className: 'box',
      'data-look': props.look,
      'data-tone': props.tone ?? undefined,
    },
    props.children,
  );
}

type BoxProps = {
  children: ReactNode;
  element?: BoxElement | undefined;
  label?: string | undefined;
  labelledBy?: string | undefined;
  look: BoxLook;
  tone?: BoxTone | null | undefined;
};
