import type { ReactNode } from 'react';
import { createElement } from 'react';
import '#source/client/design-system/app-shell.css';
import '#source/client/design-system/wizard-frame.css';

export enum WizardListLook {
  LEGEND = 'legend-list',
  NOTES = 'note-grid',
  NUMBERED = 'numbered-steps',
}

export enum WizardPanelLook {
  ASIDE = 'wizard-aside',
  CARD = 'wizard-card',
}

export enum WizardPart {
  ACTIONS = 'wizard-actions',
  ASIDE_TITLE = 'wizard-aside-title',
  EYEBROW = 'wizard-eyebrow',
  FOOTNOTE = 'wizard-footnote',
  LEGEND_NAME = 'legend-name',
  LEGEND_NOTE = 'legend-note',
  NOTE_TAG = 'note-grid-tag',
  NOTE_TEXT = 'note-grid-text',
  SOURCE = 'wizard-source',
  STEP_NAME = 'numbered-step-name',
  STEP_NOTE = 'numbered-step-note',
  STEP_NUMBER = 'numbered-step-number',
  TEXT = 'wizard-text',
  TITLE = 'wizard-title',
  WHY = 'wizard-why',
  WHY_TITLE = 'wizard-why-title',
}

export function Wizard(props: WizardFrameProps): ReactNode {
  return <div className="wizard">{props.children}</div>;
}

export function WizardBar(props: WizardBarProps): ReactNode {
  return (
    <header className="wizard-bar">
      <span className="wizard-brand">
        {props.brandMark}
        <span className="brand-name">{props.brandName}</span>
      </span>
      <span className="wizard-bar-end">{props.end}</span>
    </header>
  );
}

export function WizardColumns(props: WizardFrameProps): ReactNode {
  return <div className="wizard-columns">{props.children}</div>;
}

export function WizardPanel(props: WizardPanelProps): ReactNode {
  return createElement(
    panelElement(props.look),
    { 'aria-label': props.label, className: props.look },
    props.children,
  );
}

export function WizardSlot(props: WizardPartProps): ReactNode {
  return <div className={props.part}>{props.children}</div>;
}

export function WizardSpan(props: WizardPartProps): ReactNode {
  return <span className={props.part}>{props.children}</span>;
}

export function WizardList(props: WizardListProps): ReactNode {
  return createElement(listElement(props.look), { className: props.look }, props.children);
}

export function WizardListItem(props: WizardListItemProps): ReactNode {
  return <li className={itemClass(props.look)}>{props.children}</li>;
}

function panelElement(look: WizardPanelLook): string {
  switch (look) {
    case WizardPanelLook.ASIDE:
      return 'aside';
    case WizardPanelLook.CARD:
      return 'section';
  }
}

function listElement(look: WizardListLook): string {
  switch (look) {
    case WizardListLook.LEGEND:
    case WizardListLook.NOTES:
      return 'ul';
    case WizardListLook.NUMBERED:
      return 'ol';
  }
}

function itemClass(look: WizardListLook): string {
  switch (look) {
    case WizardListLook.LEGEND:
      return 'legend-item';
    case WizardListLook.NOTES:
      return 'note-grid-item';
    case WizardListLook.NUMBERED:
      return 'numbered-step';
  }
}

type WizardBarProps = {
  readonly brandMark: ReactNode;
  readonly brandName: string;
  readonly end: ReactNode;
};

type WizardFrameProps = { readonly children: ReactNode };

type WizardListItemProps = { readonly children: ReactNode; readonly look: WizardListLook };

type WizardListProps = { readonly children: ReactNode; readonly look: WizardListLook };

type WizardPanelProps = {
  readonly children: ReactNode;
  readonly label: string;
  readonly look: WizardPanelLook;
};

type WizardPartProps = { readonly children: ReactNode; readonly part: WizardPart };
