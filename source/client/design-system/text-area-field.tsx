import type { ReactNode } from 'react';
import { useId } from 'react';
import { LockedControl } from '#source/client/design-system/locked-control';
import '#source/client/design-system/field.css';

export function TextAreaField(props: TextAreaFieldProps): ReactNode {
  const id = useId();
  const disabledReason = props.disabledReason ?? null;
  const hint = disabledReason ?? props.hint;
  const defaultValue = props.defaultValue ?? undefined;
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {props.label}
      </label>
      <LockedControl
        disabledReason={disabledReason}
        name={props.name}
        value={props.value ?? defaultValue ?? ''}
      >
        <textarea
          className="field-area field-control"
          defaultValue={props.value == null ? defaultValue : undefined}
          disabled={disabledReason != null}
          id={id}
          maxLength={props.maximumLength}
          name={disabledReason == null ? props.name : undefined}
          onChange={(event) => props.onChange?.(event.currentTarget.value)}
          required={props.isRequired}
          rows={props.rowCount}
          value={props.value}
        />
      </LockedControl>
      {hint == null ? null : <p className="field-hint">{hint}</p>}
    </div>
  );
}

type TextAreaFieldProps = {
  defaultValue?: string | null | undefined;
  disabledReason?: string | null | undefined;
  hint?: string | undefined;
  isRequired?: boolean | undefined;
  label: string;
  maximumLength: number;
  name: string;
  onChange?: ((value: string) => void) | undefined;
  rowCount?: number | undefined;
  value?: string | undefined;
};
