import type { ReactNode } from 'react';
import type { FormSubmit } from '#source/client/forms.ts';
import { Status, TextSize, TextWeight } from '#source/client/design-system/typography.tsx';

export function InlineForm(props: InlineFormProps): ReactNode {
  return (
    <form className="inline-form" onSubmit={props.onSubmit}>
      {props.children}
    </form>
  );
}

export function ValueBox(props: ValueBoxProps): ReactNode {
  return (
    <span className="value-box">
      <Status isNumeric size={TextSize.MEDIUM} weight={TextWeight.SEMIBOLD}>
        {props.children}
      </Status>
    </span>
  );
}

type InlineFormProps = {
  children: ReactNode;
  onSubmit: (event: FormSubmit) => void;
};

type ValueBoxProps = {
  children: ReactNode;
};
