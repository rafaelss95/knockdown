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
        required={props.isRequired}
        rows={props.rowCount}
        value={props.value ?? undefined}
      />
      {props.hint == null ? null : <p className="field-hint">{props.hint}</p>}
    </div>
  );
}

type TextAreaFieldProps = {
  defaultValue?: string | null | undefined;
  hint?: string | undefined;
  isRequired?: boolean | undefined;
  label: string;
  name: string;
  onChange?: ((value: string) => void) | undefined;
  placeholder?: string | undefined;
  rowCount?: number | undefined;
  value?: string | undefined;
};
