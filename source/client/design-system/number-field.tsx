import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input';
import { digitsOnly } from '#source/client/design-system/masks';
import { TextInput } from '#source/client/design-system/text-input';

const numberFormat: InputFormat = {
  clean: digitsOnly,
  inputMode: 'numeric',
  maximumLength: 12,
  type: 'text',
};

export function NumberField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={numberFormat} />;
}
