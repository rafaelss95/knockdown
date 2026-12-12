import type { ReactNode } from 'react';
import type { FillLevel } from '#source/client/design-system/fill-mark';
import { FillMark } from '#source/client/design-system/fill-mark';
import {
  Heading,
  HeadingLevel,
  Paragraph,
  Text,
  TextWeight,
} from '#source/client/design-system/typography';
import '#source/client/design-system/app-shell.css';
import '#source/client/design-system/wizard.css';

export enum StepState {
  CURRENT = 'current',
  DONE = 'done',
  NEXT = 'next',
}

export function Wizard(props: WizardProps): ReactNode {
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

export function Stepper(props: StepperProps): ReactNode {
  return (
    <ol className="wizard-steps">
      {props.steps.map((step, index) => (
        <li className="wizard-step" data-state={step.state} key={step.name}>
          <span className="step-number">{String(index + 1)}</span>
          <span className="step-name">{step.name}</span>
          <span className="step-name-numbered">{step.numberedName}</span>
        </li>
      ))}
    </ol>
  );
}

export function WizardColumns(props: WizardProps): ReactNode {
  return <div className="wizard-columns">{props.children}</div>;
}

export function WizardCard(props: WizardCardProps): ReactNode {
  return (
    <section aria-label={props.title} className="wizard-card">
      <div className="wizard-eyebrow">
        <Paragraph>{props.eyebrow}</Paragraph>
      </div>
      <div className="wizard-title">
        <Heading level={HeadingLevel.ONE} weight={TextWeight.BOLD}>
          {props.title}
        </Heading>
      </div>
      <div className="wizard-text">
        <Paragraph>{props.text}</Paragraph>
      </div>
      {props.children}
      <div className="wizard-actions">{props.actions}</div>
    </section>
  );
}

export function WizardAside(props: WizardAsideProps): ReactNode {
  return (
    <aside aria-label={props.title} className="wizard-aside">
      {props.eyebrow == null ? null : (
        <div className="wizard-eyebrow">
          <Paragraph>{props.eyebrow}</Paragraph>
        </div>
      )}
      <div className={props.eyebrow == null ? 'wizard-eyebrow' : 'wizard-aside-title'}>
        <Heading
          level={HeadingLevel.TWO}
          weight={props.eyebrow == null ? TextWeight.REGULAR : TextWeight.SEMIBOLD}
        >
          {props.title}
        </Heading>
      </div>
      {props.children}
    </aside>
  );
}

export function WizardFootnote(props: WizardTextProps): ReactNode {
  return (
    <div className="wizard-footnote">
      <Paragraph>{props.children}</Paragraph>
    </div>
  );
}

export function WizardSource(props: WizardTextProps): ReactNode {
  return (
    <div className="wizard-source">
      <Paragraph>{props.children}</Paragraph>
    </div>
  );
}

export function WizardWhy(props: WizardWhyProps): ReactNode {
  return (
    <div className="wizard-why">
      <span className="wizard-why-title">
        <Text>{props.title}</Text>
      </span>
      <Text>{props.children}</Text>
    </div>
  );
}

export function NoteGrid(props: NoteGridProps): ReactNode {
  return (
    <ul className="note-grid">
      {props.notes.map((note) => (
        <li className="note-grid-item" key={note.tag}>
          <span className="note-grid-tag">
            <Text>{note.tag}</Text>
          </span>
          <span className="note-grid-text">
            <Text>{note.text}</Text>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function LegendList(props: LegendListProps): ReactNode {
  return (
    <ul className="legend-list">
      {props.entries.map((entry) => (
        <li className="legend-item" key={entry.name}>
          <FillMark level={entry.fill} />
          <span className="legend-name">
            <Text>{entry.name}</Text>
          </span>
          <span className="legend-note">
            <Text>{entry.note}</Text>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function NumberedSteps(props: NumberedStepsProps): ReactNode {
  return (
    <ol className="numbered-steps">
      {props.steps.map((step, index) => (
        <li className="numbered-step" key={step.name}>
          <span className="numbered-step-number">
            <Text>{String(index + props.firstNumber)}</Text>
          </span>
          <span className="numbered-step-name">
            <Text>{step.name}</Text>
          </span>
          <span className="numbered-step-note">
            <Text>{step.note}</Text>
          </span>
        </li>
      ))}
    </ol>
  );
}

type WizardStep = {
  name: string;
  numberedName: string;
  state: StepState;
};

type WizardProps = {
  children: ReactNode;
};

type WizardBarProps = {
  brandMark: ReactNode;
  brandName: string;
  end: ReactNode;
};

type StepperProps = {
  steps: readonly WizardStep[];
};

type WizardCardProps = {
  actions: ReactNode;
  children: ReactNode;
  eyebrow: string;
  text: ReactNode;
  title: string;
};

type WizardAsideProps = {
  children: ReactNode;
  eyebrow?: string | undefined;
  title: string;
};

type WizardTextProps = {
  children: ReactNode;
};

type WizardWhyProps = {
  children: ReactNode;
  title: string;
};

type NoteGridProps = {
  notes: readonly GridNote[];
};

type GridNote = {
  tag: string;
  text: string;
};

type LegendListProps = {
  entries: readonly LegendEntry[];
};

type LegendEntry = {
  fill: FillLevel;
  name: string;
  note: string;
};

type NumberedStepsProps = {
  firstNumber: number;
  steps: readonly NumberedStep[];
};

type NumberedStep = {
  name: string;
  note: string;
};
