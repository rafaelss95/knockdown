import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input.tsx';
import { keptText } from '#source/client/design-system/masks.ts';
import { sameLabel, TextInput } from '#source/client/design-system/text-input.tsx';

const textFormat: InputFormat = {
  clean: keptText,
  inputMode: 'text',
  label: sameLabel,
  type: 'text',
};

export function TextField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={textFormat} />;
}
