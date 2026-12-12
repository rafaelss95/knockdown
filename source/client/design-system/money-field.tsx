import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input';
import { designText } from '#source/client/design-system/design-text';
import { groupedDecimal } from '#source/client/design-system/masks';
import { TextInput } from '#source/client/design-system/text-input';

const MAXIMUM_MONEY_LENGTH = 16;
const moneyFormat: InputFormat = {
  clean: groupedDecimal,
  inputMode: 'decimal',
  label: moneyLabel,
  maximumLength: MAXIMUM_MONEY_LENGTH,
  type: 'text',
};

export function MoneyField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={moneyFormat} />;
}

function moneyLabel(label: string): string {
  return label.endsWith(designText().moneySuffix) ? label : `${label} ${designText().moneySuffix}`;
}
