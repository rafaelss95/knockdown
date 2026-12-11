import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input.tsx';
import { keptText } from '#source/client/design-system/masks.ts';
import { sameLabel, TextInput } from '#source/client/design-system/text-input.tsx';

const linkFormat: InputFormat = {
  clean: keptText,
  inputMode: 'url',
  label: sameLabel,
  type: 'url',
};

export function LinkField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={linkFormat} />;
}
