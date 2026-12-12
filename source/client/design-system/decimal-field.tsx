import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input';
import { groupedDecimal } from '#source/client/design-system/masks';
import { sameLabel, TextInput } from '#source/client/design-system/text-input';

const MAXIMUM_DECIMAL_LENGTH = 16;
const decimalFormat: InputFormat = {
  clean: groupedDecimal,
  inputMode: 'decimal',
  label: sameLabel,
  maximumLength: MAXIMUM_DECIMAL_LENGTH,
  type: 'text',
};

export function DecimalField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={decimalFormat} />;
}
