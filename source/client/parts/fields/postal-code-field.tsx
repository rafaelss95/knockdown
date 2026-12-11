import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/parts/fields/text-input.tsx';
import { postalCodeText } from '#source/client/parts/fields/masks.ts';
import { sameLabel, TextInput } from '#source/client/parts/fields/text-input.tsx';

const postalCodeFormat: InputFormat = {
  clean: postalCodeText,
  inputMode: 'numeric',
  label: sameLabel,
  type: 'text',
};

export function PostalCodeField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={postalCodeFormat} />;
}
