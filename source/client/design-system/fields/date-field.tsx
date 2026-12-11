import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/fields/text-input.tsx';
import { keptText } from '#source/client/design-system/fields/masks.ts';
import { sameLabel, TextInput } from '#source/client/design-system/fields/text-input.tsx';

const dateFormat: InputFormat = {
  clean: keptText,
  inputMode: 'text',
  label: sameLabel,
  type: 'date',
};

export function DateField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={dateFormat} />;
}
