import type { ReactNode } from 'react';
import '#source/client/design-system/stepper.css';

export enum StepState {
  CURRENT = 'current',
  DONE = 'done',
  NEXT = 'next',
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

type StepperProps = { readonly steps: readonly WizardStep[] };

type WizardStep = {
  readonly name: string;
  readonly numberedName: string;
  readonly state: StepState;
};
