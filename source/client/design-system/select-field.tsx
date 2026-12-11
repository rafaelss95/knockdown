import type { ReactNode } from 'react';
import { useId } from 'react';
import type { SelectOption } from '#source/client/design-system/select.tsx';
import { designText } from '#source/client/design-system/design-text.ts';
import { Select } from '#source/client/design-system/select.tsx';
import { Tooltip } from '#source/client/design-system/tooltip.tsx';

export function SelectField(props: SelectFieldProps): ReactNode {
  const id = useId();
  return (
    <div className="field" data-example={props.isExample === true ? 'true' : undefined}>
      <label className="field-label" htmlFor={id}>
        {props.label}
      </label>
      {props.disabledReason == null ? (
        <Select
          defaultValue={props.defaultValue}
          id={id}
          isDisabled={props.isExample}
          name={props.name}
          onChange={props.onChange}
          options={props.options}
          placeholder={props.placeholder ?? designText().chooseOption}
          value={props.value}
        />
      ) : (
        <>
          <Tooltip label={props.disabledReason}>
            <div className="disabled-control">
              <Select
                id={id}
                isDisabled
                options={props.options}
                placeholder={props.placeholder ?? designText().chooseOption}
                value={props.value}
              />
            </div>
          </Tooltip>
          <input name={props.name} type="hidden" value={props.value ?? ''} />
        </>
      )}
      {props.hint == null ? null : <p className="field-hint">{props.hint}</p>}
    </div>
  );
}

type SelectFieldProps = {
  defaultValue?: string | undefined;
  disabledReason?: string | null | undefined;
  hint?: string | undefined;
  isExample?: boolean | undefined;
  label: string;
  name?: string | undefined;
  onChange?: ((value: string) => void) | undefined;
  options: readonly SelectOption[];
  placeholder?: string | undefined;
  value?: string | undefined;
};
