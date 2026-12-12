import type { ReactNode } from 'react';
import { useId } from 'react';
import { Tooltip } from '#source/client/design-system/tooltip';
import '#source/client/design-system/field.css';

export function TextAreaField(props: TextAreaFieldProps): ReactNode {
  const id = useId();
  const disabledReason = props.disabledReason ?? null;
  const hint = disabledReason ?? props.hint;
  const control = (
    <textarea
      className="field-area field-control"
      defaultValue={props.value == null ? (props.defaultValue ?? undefined) : undefined}
      disabled={disabledReason != null}
      id={id}
      maxLength={props.maximumLength}
      name={disabledReason == null ? props.name : undefined}
      onChange={(event) => props.onChange?.(event.currentTarget.value)}
      placeholder={props.placeholder}
      required={props.isRequired}
      rows={props.rowCount}
      value={props.value ?? undefined}
    />
  );
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {props.label}
      </label>
      {disabledReason == null ? (
        control
      ) : (
        <>
          <Tooltip label={disabledReason}>
            <div className="disabled-control">{control}</div>
          </Tooltip>
          <input name={props.name} type="hidden" value={props.value ?? props.defaultValue ?? ''} />
        </>
      )}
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
  placeholder?: string | undefined;
  rowCount?: number | undefined;
  value?: string | undefined;
};
