import type { ReactNode } from 'react';
import { Select as BaseSelect } from '@base-ui/react/select';
import { useFormEdit } from '#source/client/design-system/form-edit';
import { CheckIcon, ChevronDownIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/check-square.css';
import '#source/client/design-system/select.css';
import '#source/client/design-system/select-check.css';

const LIST_OFFSET_IN_PIXELS = 6;

export enum SelectLook {
  CHIP = 'chip',
  FIELD = 'field',
  INLINE = 'inline',
}

export function Select(props: SelectProps): ReactNode {
  const markEdited = useFormEdit();
  return (
    <BaseSelect.Root
      defaultValue={props.defaultValue}
      disabled={props.isDisabled}
      items={props.options}
      modal={false}
      name={props.name}
      onValueChange={(value) => {
        markEdited();
        if (typeof value === 'string') {
          props.onChange?.(value);
        }
      }}
      value={props.value}
    >
      <SelectTrigger id={props.id} isActive={props.isActive} label={props.label} look={props.look}>
        <BaseSelect.Value className="select-value" placeholder={props.placeholder}>
          {(value: unknown) => shownText(props, typeof value === 'string' ? [value] : [])}
        </BaseSelect.Value>
      </SelectTrigger>
      <SelectList options={props.options} />
    </BaseSelect.Root>
  );
}

export function MultipleSelect(props: MultipleSelectProps): ReactNode {
  const markEdited = useFormEdit();
  return (
    <BaseSelect.Root
      defaultValue={props.defaultValues}
      items={props.options}
      modal={false}
      multiple
      name={props.name}
      onValueChange={(values) => {
        markEdited();
        if (Array.isArray(values)) {
          props.onChange?.(textsOf(values));
        }
      }}
      value={props.values}
    >
      <SelectTrigger id={props.id} isActive={props.isActive} label={props.label} look={props.look}>
        <BaseSelect.Value className="select-value">
          {(values: unknown) => props.summary(Array.isArray(values) ? textsOf(values) : [])}
        </BaseSelect.Value>
      </SelectTrigger>
      <SelectList isMultiple options={props.options} />
    </BaseSelect.Root>
  );
}

function SelectTrigger(props: SelectTriggerProps): ReactNode {
  return (
    <BaseSelect.Trigger
      aria-label={props.label}
      className="select-trigger"
      data-active={props.isActive === true ? 'true' : undefined}
      data-look={props.look ?? SelectLook.FIELD}
      id={props.id}
    >
      {props.children}
      <BaseSelect.Icon className="select-icon">
        <ChevronDownIcon />
      </BaseSelect.Icon>
    </BaseSelect.Trigger>
  );
}

function SelectList(props: SelectListProps): ReactNode {
  return (
    <BaseSelect.Portal>
      <BaseSelect.Positioner
        alignItemWithTrigger={false}
        className="select-positioner"
        sideOffset={LIST_OFFSET_IN_PIXELS}
      >
        <BaseSelect.Popup className="select-list">
          {props.options.map((option) => (
            <BaseSelect.Item
              className="select-option"
              data-kind={props.isMultiple === true ? 'multiple' : undefined}
              key={option.value}
              value={option.value}
            >
              {props.isMultiple === true ? (
                <span className="check-square select-box">
                  <BaseSelect.ItemIndicator className="select-box-mark">
                    <CheckIcon />
                  </BaseSelect.ItemIndicator>
                </span>
              ) : null}
              <BaseSelect.ItemText>{option.label}</BaseSelect.ItemText>
              {props.isMultiple === true ? null : (
                <BaseSelect.ItemIndicator className="select-check">
                  <CheckIcon />
                </BaseSelect.ItemIndicator>
              )}
            </BaseSelect.Item>
          ))}
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  );
}

function shownText(props: SelectProps, values: readonly string[]): string {
  if (props.summary != null) {
    return props.summary(values);
  }
  const [label] = labelsOf(props.options, values);
  return label ?? props.placeholder ?? '';
}

export function labelsOf(
  options: readonly SelectOption[],
  values: readonly string[],
): readonly string[] {
  const labels: string[] = [];
  for (const option of options) {
    if (values.includes(option.value)) {
      labels.push(option.label);
    }
  }
  return labels;
}

function textsOf(values: readonly unknown[]): readonly string[] {
  return values.filter((value) => typeof value === 'string');
}

export type SelectOption = { readonly label: string; readonly value: string };

type MultipleSelectProps = {
  readonly defaultValues?: readonly string[] | undefined;
  readonly id?: string | undefined;
  readonly isActive?: boolean | undefined;
  readonly label?: string | undefined;
  readonly look?: SelectLook | undefined;
  readonly name: string;
  readonly onChange?: ((values: readonly string[]) => void) | undefined;
  readonly options: readonly SelectOption[];
  readonly summary: (values: readonly string[]) => string;
  readonly values?: readonly string[] | undefined;
};

type SelectListProps = {
  readonly isMultiple?: boolean | undefined;
  readonly options: readonly SelectOption[];
};

type SelectProps = {
  readonly defaultValue?: string | undefined;
  readonly id?: string | undefined;
  readonly isActive?: boolean | undefined;
  readonly isDisabled?: boolean | undefined;
  readonly label?: string | undefined;
  readonly look?: SelectLook | undefined;
  readonly name?: string | undefined;
  readonly onChange?: ((value: string) => void) | undefined;
  readonly options: readonly SelectOption[];
  readonly placeholder?: string | undefined;
  readonly summary?: ((values: readonly string[]) => string) | undefined;
  readonly value?: string | undefined;
};

type SelectTriggerProps = {
  readonly children: ReactNode;
  readonly id?: string | undefined;
  readonly isActive?: boolean | undefined;
  readonly label?: string | undefined;
  readonly look?: SelectLook | undefined;
};
