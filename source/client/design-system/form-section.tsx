import type { ReactNode } from 'react';
import { useId } from 'react';
import {
  Heading,
  HeadingLevel,
  Text,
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
        isReaderOnly={props.isTitleHidden === true}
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

export function Fieldset(props: FieldsetProps): ReactNode {
  return (
    <fieldset className="field-group">
      <legend className="field-legend">
        <Text size={TextSize.SMALL} tone={TextTone.SOFT}>
          {props.legend}
        </Text>
      </legend>
      <div className="field-group-items">{props.children}</div>
    </fieldset>
  );
}

export function FieldRow(props: FieldRowProps): ReactNode {
  return <div className="field-row">{props.children}</div>;
}

type FormSectionProps = {
  children: ReactNode;
  isTitleHidden?: boolean | undefined;
  title: string;
};

type FieldsetProps = {
  children: ReactNode;
  legend: string;
};

type FieldRowProps = {
  children: ReactNode;
};
