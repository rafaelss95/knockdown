import type { HTMLAttributes, ReactNode } from 'react';
import { Checkbox } from '@base-ui/react/checkbox';
import { Field } from '@base-ui/react/field';
import { Input } from '@base-ui/react/input';
import { Slider } from '@base-ui/react/slider';
import { useId, useState } from 'react';
import type { SelectOption } from '#source/client/parts/select.tsx';
import { copy, rangeText } from '#source/client/copy.ts';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';
import { MultipleSelect, Select } from '#source/client/parts/select.tsx';
import { Tooltip } from '#source/client/parts/tooltip.tsx';

const POSTAL_CODE_LENGTH = 8;
const DECIMAL_DIGIT_COUNT = 2;
const POSTAL_CODE_PREFIX_LENGTH = 5;

export enum TextKind {
  DATE = 'date',
  DECIMAL = 'decimal',
  EMAIL = 'email',
  MONEY = 'money',
  NUMERIC = 'numeric',
  POSTAL_CODE = 'postal-code',
  SEARCH = 'search',
  TEXT = 'text',
  TIME = 'time',
  URL = 'url',
}

export function TextField(props: TextFieldProps): ReactNode {
  const disabledReason = props.disabledReason ?? null;
  const input = (
    <Input
      autoComplete={props.autoComplete}
      className="field-control"
      defaultValue={
        props.value == null && props.defaultValue != null
          ? cleanedText(props.kind, props.defaultValue)
          : undefined
      }
      inputMode={inputModeOf(props.kind)}
      onInput={(event) => {
        const field = event.currentTarget;
        const cleaned = cleanedText(props.kind, field.value).slice(0, props.maximumLength);
        if (cleaned !== field.value) {
          field.value = cleaned;
        }
      }}
      onValueChange={(next) =>
        props.onChange?.(cleanedText(props.kind, next).slice(0, props.maximumLength))
      }
      placeholder={props.placeholder}
      required={props.isRequired}
      type={inputTypeOf(props.kind)}
      value={props.value == null ? undefined : cleanedText(props.kind, props.value)}
    />
  );
  return (
    <Field.Root
      className="field"
      data-example={props.isExample === true ? 'true' : undefined}
      disabled={props.isExample === true || disabledReason != null}
      name={props.name}
    >
      <Field.Label className={props.isLabelHidden === true ? 'visually-hidden' : 'field-label'}>
        {fieldLabel(props.kind, props.label)}
      </Field.Label>
      {disabledReason == null ? (
        input
      ) : (
        <>
          <Tooltip label={disabledReason}>
            <div className="disabled-control">{input}</div>
          </Tooltip>
          <input name={props.name} type="hidden" value={props.value ?? ''} />
        </>
      )}
      {props.hint == null ? null : (
        <Field.Description className="field-hint">{props.hint}</Field.Description>
      )}
    </Field.Root>
  );
}

export function SearchBox(props: SearchBoxProps): ReactNode {
  const [text, setText] = useState(props.defaultValue);
  return (
    <search className="search-field">
      <form
        className="search-form"
        onSubmit={(event) => {
          event.preventDefault();
          props.onSearch(text.trim());
        }}
      >
        <input
          aria-label={props.label}
          name={props.name}
          onChange={(event) => setText(event.currentTarget.value)}
          placeholder={props.label}
          type="search"
          value={text}
        />
        {text.length === 0 ? null : (
          <Tooltip label={props.clearLabel}>
            <button
              aria-label={props.clearLabel}
              className="search-clear"
              onClick={() => {
                setText('');
                props.onSearch('');
              }}
              type="button"
            >
              <Icon kind={IconKind.CLOSE} />
            </button>
          </Tooltip>
        )}
        <Tooltip label={props.submitLabel}>
          <button aria-label={props.submitLabel} className="search-submit" type="submit">
            <Icon kind={IconKind.SEARCH} />
          </button>
        </Tooltip>
      </form>
    </search>
  );
}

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
          placeholder={props.placeholder ?? copy.chooseOption}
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
                placeholder={props.placeholder ?? copy.chooseOption}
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

export function MultipleSelectField(props: MultipleSelectFieldProps): ReactNode {
  const id = useId();
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {props.label}
      </label>
      <MultipleSelect
        defaultValues={props.defaultValues}
        id={id}
        name={props.name}
        onChange={props.onChange}
        options={props.options}
        summary={props.summary}
      />
    </div>
  );
}

export function CheckboxField(props: CheckboxFieldProps): ReactNode {
  const id = useId();
  return (
    <div className="check-field">
      <Checkbox.Root
        checked={props.isChecked}
        className="checkbox"
        defaultChecked={props.isDefaultChecked}
        id={id}
        name={props.name}
        onCheckedChange={props.onChange}
        value={props.value ?? 'true'}
      >
        <Checkbox.Indicator className="checkbox-mark">
          <Icon kind={IconKind.CHECK} />
        </Checkbox.Indicator>
      </Checkbox.Root>
      <label className="check-label" htmlFor={id}>
        {props.label}
      </label>
    </div>
  );
}

export function CheckboxGroupField(props: CheckboxGroupFieldProps): ReactNode {
  return (
    <fieldset className="field-group">
      <legend className="field-label">{props.label}</legend>
      <div className="check-list">
        {props.options.map((option) => (
          <CheckboxField
            isDefaultChecked={props.defaultValues?.includes(option.value)}
            key={option.value}
            label={option.label}
            name={props.name}
            value={option.value}
          />
        ))}
      </div>
    </fieldset>
  );
}

export function SliderField(props: SliderFieldProps): ReactNode {
  const [value, setValue] = useState(props.defaultValue);
  const labelId = useId();
  return (
    <div className="field-group">
      <p className="field-label" id={labelId}>
        {props.label}
      </p>
      <output className="field-value">{props.format(value)}</output>
      <Slider.Root
        aria-labelledby={labelId}
        className="slider"
        max={props.maximum}
        min={props.minimum}
        onValueChange={(next) => {
          if (typeof next === 'number') {
            setValue(next);
          }
        }}
        step={props.step}
        value={value}
      >
        <Slider.Control className="slider-control">
          <Slider.Track className="slider-track">
            <Slider.Indicator className="slider-indicator" />
            <Slider.Thumb aria-label={props.label} className="slider-thumb" />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
      <input
        name={props.name}
        type="hidden"
        value={value === props.minimum ? '' : String(Math.round(value / props.unit))}
      />
    </div>
  );
}

export function RangeSliderField(props: RangeSliderFieldProps): ReactNode {
  const [values, setValues] = useState<readonly number[]>([props.low, props.high]);
  const [low = props.minimum, high = props.maximum] = values;
  const labelId = useId();
  return (
    <div className="field-group">
      <p className="field-label" id={labelId}>
        {props.label}
      </p>
      <output className="field-value">{rangeText(props.format(low), props.format(high))}</output>
      <Slider.Root
        aria-labelledby={labelId}
        className="slider"
        max={props.maximum}
        min={props.minimum}
        onValueChange={(next) => {
          if (Array.isArray(next)) {
            setValues(next);
          }
        }}
        step={props.step}
        value={[low, high]}
      >
        <Slider.Control className="slider-control">
          <Slider.Track className="slider-track">
            <Slider.Indicator className="slider-indicator" />
            <Slider.Thumb aria-label={props.lowLabel} className="slider-thumb" index={0} />
            <Slider.Thumb aria-label={props.highLabel} className="slider-thumb" index={1} />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
      <input
        name={props.lowName}
        type="hidden"
        value={low === props.minimum ? '' : String(Math.round(low / props.unit))}
      />
      <input
        name={props.highName}
        type="hidden"
        value={high === props.maximum ? '' : String(Math.round(high / props.unit))}
      />
    </div>
  );
}

export function FileField(props: FileFieldProps): ReactNode {
  const id = useId();
  const [fileName, setFileName] = useState<string | null>(null);
  return (
    <div className="field">
      <label className="file-drop" htmlFor={id}>
        <Icon kind={IconKind.FILE_UP} />
        <span className="file-drop-title">{fileName ?? props.label}</span>
        {props.hint == null ? null : <span className="field-hint">{props.hint}</span>}
      </label>
      <input
        accept={props.accept}
        className="file-input"
        id={id}
        name={props.name}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0] ?? null;
          setFileName(file?.name ?? null);
          props.onChange?.(file);
        }}
        required={props.isRequired}
        type="file"
      />
    </div>
  );
}

function cleanedText(kind: TextKind | undefined, text: string): string {
  switch (kind) {
    case TextKind.DECIMAL:
    case TextKind.MONEY:
      return groupedDecimal(text);
    case TextKind.NUMERIC:
      return text.replaceAll(/\D/gu, '');
    case TextKind.POSTAL_CODE:
      return postalCodeText(text.replaceAll(/\D/gu, '').slice(0, POSTAL_CODE_LENGTH));
    case TextKind.DATE:
    case TextKind.EMAIL:
    case TextKind.SEARCH:
    case TextKind.TEXT:
    case TextKind.TIME:
    case TextKind.URL:
    case undefined:
      return text;
  }
}

function fieldLabel(kind: TextKind | undefined, label: string): string {
  return kind === TextKind.MONEY && !label.endsWith(copy.moneySuffix)
    ? `${label} ${copy.moneySuffix}`
    : label;
}

function groupedDecimal(text: string): string {
  const kept = text.replaceAll(/[^\d,]/gu, '');
  const [whole = '', ...rest] = kept.split(',');
  const digits = whole.replace(/^0+(?=\d)/u, '');
  const grouped = digits.replaceAll(/\B(?=(?:\d{3})+(?!\d))/gu, '.');
  return kept.includes(',') ? `${grouped},${rest.join('').slice(0, DECIMAL_DIGIT_COUNT)}` : grouped;
}

function postalCodeText(digits: string): string {
  return digits.length > POSTAL_CODE_PREFIX_LENGTH
    ? `${digits.slice(0, POSTAL_CODE_PREFIX_LENGTH)}-${digits.slice(POSTAL_CODE_PREFIX_LENGTH)}`
    : digits;
}

function inputTypeOf(kind: TextKind | undefined): string {
  switch (kind) {
    case TextKind.DATE:
      return 'date';
    case TextKind.EMAIL:
      return 'email';
    case TextKind.SEARCH:
      return 'search';
    case TextKind.TIME:
      return 'time';
    case TextKind.URL:
      return 'url';
    case TextKind.DECIMAL:
    case TextKind.MONEY:
    case TextKind.NUMERIC:
    case TextKind.POSTAL_CODE:
    case TextKind.TEXT:
    case undefined:
      return 'text';
  }
}

function inputModeOf(kind: TextKind | undefined): InputMode {
  switch (kind) {
    case TextKind.DECIMAL:
    case TextKind.MONEY:
      return 'decimal';
    case TextKind.NUMERIC:
    case TextKind.POSTAL_CODE:
      return 'numeric';
    case TextKind.DATE:
    case TextKind.EMAIL:
    case TextKind.SEARCH:
    case TextKind.TEXT:
    case TextKind.TIME:
    case TextKind.URL:
    case undefined:
      return 'text';
  }
}

type CheckboxGroupFieldProps = {
  defaultValues?: readonly string[] | undefined;
  label: string;
  name: string;
  options: readonly SelectOption[];
};

type CheckboxFieldProps = {
  isChecked?: boolean | undefined;
  isDefaultChecked?: boolean | undefined;
  label: string;
  name?: string | undefined;
  onChange?: ((isChecked: boolean) => void) | undefined;
  value?: string | undefined;
};

type FileFieldProps = {
  accept?: string | undefined;
  hint?: string | undefined;
  isRequired?: boolean | undefined;
  label: string;
  name: string;
  onChange?: ((file: File | null) => void) | undefined;
};

type InputMode = Exclude<HTMLAttributes<HTMLInputElement>['inputMode'], undefined>;

type RangeSliderFieldProps = {
  format: (value: number) => string;
  high: number;
  highLabel: string;
  highName: string;
  label: string;
  low: number;
  lowLabel: string;
  lowName: string;
  maximum: number;
  minimum: number;
  step: number;
  unit: number;
};

type SearchBoxProps = {
  clearLabel: string;
  defaultValue: string;
  label: string;
  name: string;
  onSearch: (text: string) => void;
  submitLabel: string;
};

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

type MultipleSelectFieldProps = {
  defaultValues: readonly string[];
  label: string;
  name: string;
  onChange?: ((values: readonly string[]) => void) | undefined;
  options: readonly SelectOption[];
  summary: (values: readonly string[]) => string;
};

type SliderFieldProps = {
  defaultValue: number;
  format: (value: number) => string;
  label: string;
  maximum: number;
  minimum: number;
  name: string;
  step: number;
  unit: number;
};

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

type TextFieldProps = {
  autoComplete?: string | undefined;
  defaultValue?: string | null | undefined;
  disabledReason?: string | null | undefined;
  hint?: string | undefined;
  isExample?: boolean | undefined;
  isLabelHidden?: boolean | undefined;
  isRequired?: boolean | undefined;
  kind?: TextKind | undefined;
  label: string;
  maximumLength?: number | undefined;
  name?: string | undefined;
  onChange?: ((value: string) => void) | undefined;
  placeholder?: string | undefined;
  value?: string | null | undefined;
};
