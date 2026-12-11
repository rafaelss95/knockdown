import type { ReactNode } from 'react';
import { createElement } from 'react';

export enum BoxElement {
  ASIDE = 'aside',
  DIV = 'div',
  NAVIGATION = 'nav',
  SECTION = 'section',
  SPAN = 'span',
}

export enum BoxLook {
  ACCENT = 'accent',
  BREADCRUMB = 'breadcrumb',
  CALLOUT = 'callout',
  CENTERED = 'centered',
  COLUMNS = 'columns',
  COLUMNS_MAIN = 'columns-main',
  COLUMNS_SIDE = 'columns-side',
  EMPTY = 'empty',
  EMPTY_ACTIONS = 'empty-actions',
  FIELD_ROW = 'field-row',
  FORM_SECTION = 'form-section',
  GROUP_ITEMS = 'group-items',
  MARK = 'mark',
  ROW_ACTIONS = 'row-actions',
  STATE = 'state',
  STRIP = 'strip',
  TOOLBAR = 'toolbar',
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
