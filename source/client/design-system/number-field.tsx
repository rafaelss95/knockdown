import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input';
import { digitsOnly } from '#source/client/design-system/masks';
import { sameLabel, TextInput } from '#source/client/design-system/text-input';

const numberFormat: InputFormat = {
  clean: digitsOnly,
  inputMode: 'numeric',
  label: sameLabel,
  type: 'text',
};

export function NumberField(props: NumberFieldProps): ReactNode {
  return <TextInput field={props} format={numberFormat} maximumLength={props.maximumLength} />;
}

type NumberFieldProps = DigitLimit & FieldProps;

type DigitLimit = {
  maximumLength?: number | undefined;
};
