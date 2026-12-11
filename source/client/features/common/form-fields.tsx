import type { ReactNode } from 'react';
import type { FieldProps } from '#source/client/design-system/text-input';
import type { FieldName, FieldShape, FormShape, FormValues } from '#source/contract/forms';
import { EmailField } from '#source/client/design-system/email-field';
import { TextField } from '#source/client/design-system/text-field';
import { FieldKind } from '#source/contract/forms';

const fieldComponents = {
  [FieldKind.EMAIL]: EmailField,
  [FieldKind.TEXT]: TextField,
} as const satisfies Record<FieldKind, (props: FieldProps) => ReactNode>;

export function FormFields<Shape extends FormShape>(props: FormFieldsProps<Shape>): ReactNode {
  const texts: Readonly<Partial<Record<string, FieldTexts>>> = props.texts;
  const defaultValues: Readonly<Partial<Record<string, string>>> = props.defaultValues ?? {};
  const fields: ReactNode[] = [];
  for (const [name, field] of Object.entries(props.form)) {
    const fieldTexts = texts[name];
    if (fieldTexts == null) {
      continue;
    }
    fields.push(
      <FormField
        defaultValue={defaultValues[name]}
        field={field}
        key={name}
        name={name}
        texts={fieldTexts}
      />,
    );
  }
  return fields;
}

function FormField(props: FormFieldProps): ReactNode {
  const Field = fieldComponents[props.field.kind];
  return (
    <Field
      defaultValue={props.defaultValue}
      hint={props.texts.hint}
      isRequired={props.field.isRequired}
      label={props.texts.label}
      maximumLength={props.field.maximumLength}
      name={props.name}
      placeholder={props.texts.placeholder}
    />
  );
}

type FieldTexts = {
  hint?: string | undefined;
  label: string;
  placeholder?: string | undefined;
};

type FormFieldProps = {
  defaultValue: string | undefined;
  field: FieldShape;
  name: string;
  texts: FieldTexts;
};

type FormFieldsProps<Shape> = {
  defaultValues?: Partial<FormValues<Shape>> | undefined;
  form: Shape;
  texts: Record<FieldName<Shape>, FieldTexts>;
};
