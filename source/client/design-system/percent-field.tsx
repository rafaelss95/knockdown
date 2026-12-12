import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input';
import { percentText } from '#source/client/design-system/masks';
import { sameLabel, TextInput } from '#source/client/design-system/text-input';

const MAXIMUM_PERCENT_LENGTH = 6;
const percentFormat: InputFormat = {
  clean: percentText,
  inputMode: 'decimal',
  label: sameLabel,
  maximumLength: MAXIMUM_PERCENT_LENGTH,
  type: 'text',
};

export function PercentField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={percentFormat} />;
}
