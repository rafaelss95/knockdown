import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input';
import { percentText } from '#source/client/design-system/masks';
import { TextInput } from '#source/client/design-system/text-input';

const percentFormat: InputFormat = {
  clean: percentText,
  inputMode: 'decimal',
  maximumLength: 6,
  type: 'text',
};

export function PercentField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={percentFormat} />;
}
