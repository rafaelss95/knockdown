import type { ReactNode } from 'react';
import { Select as BaseSelect } from '@base-ui/react/select';
import { useState } from 'react';
import { useFormEdit } from '#source/client/design-system/form-edit';
import { CheckIcon, ChevronDownIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/check-square.css';
import '#source/client/design-system/count-badge.css';
import '#source/client/design-system/select.css';
import '#source/client/design-system/select-check.css';

export enum SelectLook {
  CHIP = 'chip',
  FIELD = 'field',
  INLINE = 'inline',
}

export function Select(props: SelectProps): ReactNode {
  const markEdited = useFormEdit();
  const [chosenValue, setChosenValue] = useState<string | null>(props.defaultValue ?? null);
  return (
    <BaseSelect.Root
      disabled={props.isDisabled}
      items={props.options}
      modal={false}
      name={props.name}
      onValueChange={(value) => {
        markEdited();
        if (typeof value === 'string') {
          setChosenValue(value);
          props.onChange?.(value);
        }
      }}
      value={props.value ?? chosenValue}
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
  const [draftValues, setDraftValues] = useState<ReadonlyArray<string> | null>(null);
  const [chosenValues, setChosenValues] = useState<ReadonlyArray<string>>(
    props.defaultValues ?? [],
  );
  return (
    <BaseSelect.Root
      items={props.options}
      modal={false}
      multiple
      name={props.name}
      onOpenChange={(isOpen) => {
        if (isOpen || draftValues == null) {
          return;
        }
        setDraftValues(null);
        props.onChange?.(draftValues);
      }}
      onValueChange={(values) => {
        markEdited();
        if (!Array.isArray(values)) {
          return;
        }
        if (props.values == null) {
          setChosenValues(textsOf(values));
          props.onChange?.(textsOf(values));
          return;
        }
        setDraftValues(textsOf(values));
      }}
      value={draftValues ?? props.values ?? chosenValues}
    >
      <SelectTrigger
        badge={props.badge?.(draftValues ?? props.values ?? []) ?? null}
        id={props.id}
        isActive={props.isActive}
        label={props.label}
        look={props.look}
      >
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
      {props.badge == null ? null : (
        <span aria-hidden="true" className="count-badge">
          {props.badge}
        </span>
      )}
    </BaseSelect.Trigger>
  );
}

function SelectList(props: SelectListProps): ReactNode {
  return (
    <BaseSelect.Portal>
      <BaseSelect.Positioner
        alignItemWithTrigger={false}
        className="select-positioner"
        sideOffset={6}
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

function shownText(props: SelectProps, values: ReadonlyArray<string>): string {
  if (props.summary != null) {
    return props.summary(values);
  }
  const [label] = labelsOf(props.options, values);
  return label ?? props.placeholder ?? '';
}

export function labelsOf(
  options: ReadonlyArray<SelectOption>,
  values: ReadonlyArray<string>,
): ReadonlyArray<string> {
  const labels: string[] = [];
  for (const option of options) {
    if (!values.includes(option.value)) {
      continue;
    }
    labels.push(option.label);
  }
  return labels;
}

function textsOf(values: ReadonlyArray<unknown>): ReadonlyArray<string> {
  return values.filter((value) => typeof value === 'string');
}

export type MultipleChoiceProps = {
  defaultValues?: ReadonlyArray<string> | undefined;
  name: string;
  onChange?: ((values: ReadonlyArray<string>) => void) | undefined;
  options: ReadonlyArray<SelectOption>;
  summary: (values: ReadonlyArray<string>) => string;
  values?: ReadonlyArray<string> | undefined;
};

type MultipleSelectProps = MultipleChoiceProps & MultipleTriggerProps;

type MultipleTriggerProps = {
  badge?: ((values: ReadonlyArray<string>) => string | null) | undefined;
  id?: string | undefined;
  isActive?: boolean | undefined;
  label?: string | undefined;
  look?: SelectLook | undefined;
};

type SelectListProps = { isMultiple?: boolean | undefined; options: ReadonlyArray<SelectOption> };

export type SelectOption = { label: string; value: string };

type SelectProps = {
  defaultValue?: string | undefined;
  id?: string | undefined;
  isActive?: boolean | undefined;
  isDisabled?: boolean | undefined;
  label?: string | undefined;
  look?: SelectLook | undefined;
  name?: string | undefined;
  onChange?: ((value: string) => void) | undefined;
  options: ReadonlyArray<SelectOption>;
  placeholder?: string | undefined;
  summary?: ((values: ReadonlyArray<string>) => string) | undefined;
  value?: string | undefined;
};

type SelectTriggerProps = {
  badge?: string | null | undefined;
  children: ReactNode;
  id?: string | undefined;
  isActive?: boolean | undefined;
  label?: string | undefined;
  look?: SelectLook | undefined;
};
