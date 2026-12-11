import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input.tsx';
import { groupedDecimal } from '#source/client/design-system/masks.ts';
import { sameLabel, TextInput } from '#source/client/design-system/text-input.tsx';

const decimalFormat: InputFormat = {
  clean: groupedDecimal,
  inputMode: 'decimal',
  label: sameLabel,
  type: 'text',
};

export function DecimalField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={decimalFormat} />;
}
