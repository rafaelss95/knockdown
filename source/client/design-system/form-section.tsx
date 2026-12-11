import type { ReactNode } from 'react';
import { useId } from 'react';
import {
  Heading,
  HeadingLevel,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography.tsx';

export function FormSection(props: FormSectionProps): ReactNode {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="dialog-section">
      <Heading
        id={titleId}
        isLabel
        level={HeadingLevel.THREE}
        size={TextSize.TINY}
        tone={TextTone.SOFT}
        weight={TextWeight.SEMIBOLD}
      >
        {props.title}
      </Heading>
      {props.children}
    </section>
  );
}

export function FieldRow(props: FieldRowProps): ReactNode {
  return <div className="field-row">{props.children}</div>;
}

type FormSectionProps = {
  children: ReactNode;
  title: string;
};

type FieldRowProps = {
  children: ReactNode;
};
