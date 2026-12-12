import type { HTMLAttributes, ReactNode } from 'react';
import { Field } from '@base-ui/react/field';
import { Input } from '@base-ui/react/input';
import { Tooltip } from '#source/client/design-system/tooltip';
import '#source/client/design-system/field.css';
import '#source/client/design-system/typography.css';

export function TextInput(props: TextInputProps): ReactNode {
  const { field, format } = props;
  const clean = (text: string): string => format.clean(text).slice(0, field.maximumLength);
  const disabledReason = field.disabledReason ?? null;
  const hint = disabledReason ?? field.hint;
  const input = (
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
  return (
    <Field.Root
      className="field"
      data-example={field.isExample === true ? 'true' : undefined}
      disabled={field.isExample === true || disabledReason != null}
      name={field.name}
    >
      <Field.Label className={field.isLabelHidden === true ? 'visually-hidden' : 'field-label'}>
        {format.label(field.label)}
      </Field.Label>
      {disabledReason == null ? (
        input
      ) : (
        <>
          <Tooltip label={disabledReason}>
            <div className="disabled-control">{input}</div>
          </Tooltip>
          <input name={field.name} type="hidden" value={field.value ?? field.defaultValue ?? ''} />
        </>
      )}
      {hint == null ? null : <Field.Description className="field-hint">{hint}</Field.Description>}
    </Field.Root>
  );
}

export function sameLabel(label: string): string {
  return label;
}

export type FieldProps = {
  readonly autoComplete?: string | undefined;
  readonly defaultValue?: string | null | undefined;
  readonly disabledReason?: string | null | undefined;
  readonly hint?: string | undefined;
  readonly isExample?: boolean | undefined;
  readonly isLabelHidden?: boolean | undefined;
  readonly isRequired?: boolean | undefined;
  readonly label: string;
  readonly maximumLength?: number | undefined;
  readonly name?: string | undefined;
  readonly onChange?: ((value: string) => void) | undefined;
  readonly placeholder?: string | undefined;
  readonly value?: string | null | undefined;
};

export type InputFormat = {
  readonly clean: (text: string) => string;
  readonly inputMode: InputMode;
  readonly label: (label: string) => string;
  readonly type: string;
};

type InputMode = Exclude<HTMLAttributes<HTMLInputElement>['inputMode'], undefined>;

type TextInputProps = { readonly field: FieldProps; readonly format: InputFormat };
