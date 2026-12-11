import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input';
import { keptText } from '#source/client/design-system/masks';
import { sameLabel, TextInput } from '#source/client/design-system/text-input';

const textFormat: InputFormat = {
  clean: keptText,
  inputMode: 'text',
  label: sameLabel,
  type: 'text',
};

export function TextField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={textFormat} />;
}
