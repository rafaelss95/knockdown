import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/fields/text-input.tsx';
import { copy } from '#source/client/copy.ts';
import { groupedDecimal } from '#source/client/design-system/fields/masks.ts';
import { TextInput } from '#source/client/design-system/fields/text-input.tsx';

const moneyFormat: InputFormat = {
  clean: groupedDecimal,
  inputMode: 'decimal',
  label: moneyLabel,
  type: 'text',
};

export function MoneyField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={moneyFormat} />;
}

function moneyLabel(label: string): string {
  return label.endsWith(copy.moneySuffix) ? label : `${label} ${copy.moneySuffix}`;
}
