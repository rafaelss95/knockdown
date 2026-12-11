import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input';
import { groupedDecimal } from '#source/client/design-system/masks';
import { sameLabel, TextInput } from '#source/client/design-system/text-input';

const decimalFormat: InputFormat = {
  clean: groupedDecimal,
  inputMode: 'decimal',
  label: sameLabel,
  type: 'text',
};

export function DecimalField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={decimalFormat} />;
}
