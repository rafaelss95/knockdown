import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input';
import { postalCodeText } from '#source/client/design-system/masks';
import { sameLabel, TextInput } from '#source/client/design-system/text-input';

const MAXIMUM_POSTAL_CODE_LENGTH = 9;
const postalCodeFormat: InputFormat = {
  clean: postalCodeText,
  inputMode: 'numeric',
  label: sameLabel,
  maximumLength: MAXIMUM_POSTAL_CODE_LENGTH,
  type: 'text',
};

export function PostalCodeField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={postalCodeFormat} />;
}
