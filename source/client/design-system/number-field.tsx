import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input';
import { digitsOnly } from '#source/client/design-system/masks';
import { sameLabel, TextInput } from '#source/client/design-system/text-input';

const MAXIMUM_NUMBER_LENGTH = 12;
const numberFormat: InputFormat = {
  clean: digitsOnly,
  inputMode: 'numeric',
  label: sameLabel,
  maximumLength: MAXIMUM_NUMBER_LENGTH,
  type: 'text',
};

export function NumberField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={numberFormat} />;
}
