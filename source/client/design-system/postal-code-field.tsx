import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input';
import { postalCodeText } from '#source/client/design-system/masks';
import { sameLabel, TextInput } from '#source/client/design-system/text-input';

const postalCodeFormat: InputFormat = {
  clean: postalCodeText,
  inputMode: 'numeric',
  label: sameLabel,
  type: 'text',
};

export function PostalCodeField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={postalCodeFormat} />;
}
