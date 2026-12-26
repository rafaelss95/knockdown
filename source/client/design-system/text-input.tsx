import type { HTMLAttributes, ReactNode } from 'react';
import { Field } from '@base-ui/react/field';
import { Input } from '@base-ui/react/input';
import { LockedControl } from '#source/client/design-system/locked-control';
import '#source/client/design-system/field.css';
import '#source/client/design-system/typography.css';

export function TextInput(props: TextInputProps): ReactNode {
  const { field, format } = props;
  const disabledReason = field.disabledReason ?? null;
  const hint = disabledReason ?? field.hint;
  return (
    <Field.Root className="field" disabled={disabledReason != null} name={field.name}>
      <Field.Label className={field.isLabelHidden === true ? 'visually-hidden' : 'field-label'}>
        {field.label}
      </Field.Label>
      <LockedControl
        disabledReason={disabledReason}
        name={field.name}
        value={field.value ?? field.defaultValue ?? ''}
      >
        <CleanInput field={field} format={format} />
      </LockedControl>
      {hint == null ? null : <Field.Description className="field-hint">{hint}</Field.Description>}
    </Field.Root>
  );
}

function CleanInput({ field, format }: TextInputProps): ReactNode {
  const maximumLength = field.maximumLength ?? format.maximumLength ?? undefined;
  const clean = (text: string): string => format.clean(text).slice(0, maximumLength);
  return (
    <Input
      autoComplete={field.autoComplete}
      className="field-control"
      defaultValue={
        field.value == null && field.defaultValue != null ? clean(field.defaultValue) : undefined
      }
      inputMode={format.inputMode}
      onInput={(event) => {
        const control = event.currentTarget;
        const cleaned = clean(control.value);
        if (cleaned !== control.value) {
          control.value = cleaned;
        }
      }}
      onValueChange={(next) => field.onChange?.(clean(next))}
      placeholder={field.placeholder}
      required={field.isRequired}
      type={format.type}
      value={field.value == null ? undefined : clean(field.value)}
    />
  );
}

export type FieldProps = {
  autoComplete?: string | undefined;
  defaultValue?: string | null | undefined;
  disabledReason?: string | null | undefined;
  hint?: string | undefined;
  isLabelHidden?: boolean | undefined;
  isRequired?: boolean | undefined;
  label: string;
  maximumLength?: number | undefined;
  name?: string | undefined;
  onChange?: ((value: string) => void) | undefined;
  placeholder?: string | undefined;
  value?: string | null | undefined;
};

export type InputFormat = {
  clean: (text: string) => string;
  inputMode: InputMode;
  maximumLength: number | null;
  type: string;
};

type InputMode = Exclude<HTMLAttributes<HTMLInputElement>['inputMode'], undefined>;

type LengthLimit = { maximumLength: number };

export type LimitedFieldProps = FieldProps & LengthLimit;

type TextInputProps = { field: FieldProps; format: InputFormat };
