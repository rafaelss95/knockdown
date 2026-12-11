import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input.tsx';
import { designText } from '#source/client/design-system/design-text.ts';
import { groupedDecimal } from '#source/client/design-system/masks.ts';
import { TextInput } from '#source/client/design-system/text-input.tsx';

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
  return label.endsWith(designText().moneySuffix) ? label : `${label} ${designText().moneySuffix}`;
}
