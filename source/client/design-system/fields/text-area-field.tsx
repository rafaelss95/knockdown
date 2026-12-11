import type { ReactNode } from 'react';
import { useId } from 'react';

export function TextAreaField(props: TextAreaFieldProps): ReactNode {
  const id = useId();
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {props.label}
      </label>
      <textarea
        className="field-control"
        defaultValue={props.value == null ? (props.defaultValue ?? undefined) : undefined}
        id={id}
        name={props.name}
        onChange={(event) => props.onChange?.(event.currentTarget.value)}
        placeholder={props.placeholder}
        readOnly={props.disabledReason != null}
        required={props.isRequired}
        rows={props.rowCount}
        value={props.value ?? undefined}
      />
      {hintOf(props) == null ? null : <p className="field-hint">{hintOf(props)}</p>}
    </div>
  );
}

function hintOf(props: TextAreaFieldProps): string | undefined {
  return props.disabledReason ?? props.hint;
}

type TextAreaFieldProps = {
  defaultValue?: string | null | undefined;
  disabledReason?: string | null | undefined;
  hint?: string | undefined;
  isRequired?: boolean | undefined;
  label: string;
  name: string;
  onChange?: ((value: string) => void) | undefined;
  placeholder?: string | undefined;
  rowCount?: number | undefined;
  value?: string | undefined;
};
