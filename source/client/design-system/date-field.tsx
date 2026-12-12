import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input';
import { keptText } from '#source/client/design-system/masks';
import { sameLabel, TextInput } from '#source/client/design-system/text-input';

const MAXIMUM_DATE_LENGTH = 10;
const dateFormat: InputFormat = {
  clean: keptText,
  inputMode: 'text',
  label: sameLabel,
  maximumLength: MAXIMUM_DATE_LENGTH,
  type: 'date',
};

export function DateField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={dateFormat} />;
}
