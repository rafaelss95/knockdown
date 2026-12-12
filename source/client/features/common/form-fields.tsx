import type { ReactNode } from 'react';
import type { FieldProps } from '#source/client/design-system/text-input';
import type { FormField, FormSchema, FormValues } from '#source/contract/forms';
import { EmailField } from '#source/client/design-system/email-field';
import { TextField } from '#source/client/design-system/text-field';
import { FieldKind, formFields } from '#source/contract/forms';

const fieldComponents = {
  [FieldKind.EMAIL]: EmailField,
  [FieldKind.TEXT]: TextField,
} as const satisfies Record<FieldKind, (props: FieldProps) => ReactNode>;

export function FormFields<Form extends FormSchema>(props: FormFieldsProps<Form>): ReactNode {
  const texts: Readonly<Partial<Record<string, FieldTexts>>> = props.texts;
  const defaultValues: Readonly<Partial<Record<string, unknown>>> = props.defaultValues ?? {};
  const fields: ReactNode[] = [];
  for (const field of formFields(props.form)) {
    const fieldTexts = texts[field.name];
    if (fieldTexts == null) {
      continue;
    }
    const defaultValue = defaultValues[field.name];
    fields.push(
      <SchemaField
        defaultValue={typeof defaultValue === 'string' ? defaultValue : undefined}
        field={field}
        key={field.name}
        texts={fieldTexts}
      />,
    );
  }
  return fields;
}

function SchemaField(props: SchemaFieldProps): ReactNode {
  const Field = fieldComponents[props.field.kind];
  return (
    <Field
      defaultValue={props.defaultValue}
      hint={props.texts.hint}
      isRequired={props.field.isRequired}
      label={props.texts.label}
      maximumLength={props.field.maximumLength ?? undefined}
      name={props.field.name}
      placeholder={props.texts.placeholder}
    />
  );
}

type FieldTexts = {
  readonly hint?: string | undefined;
  readonly label: string;
  readonly placeholder?: string | undefined;
};

type FormFieldsProps<Form extends FormSchema> = {
  readonly defaultValues?: Partial<FormValues<Form>> | undefined;
  readonly form: Form;
  readonly texts: Record<keyof FormValues<Form>, FieldTexts>;
};

type SchemaFieldProps = {
  readonly defaultValue: string | undefined;
  readonly field: FormField;
  readonly texts: FieldTexts;
};
