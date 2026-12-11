import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/fields/text-input.tsx';
import { keptText } from '#source/client/design-system/fields/masks.ts';
import { sameLabel, TextInput } from '#source/client/design-system/fields/text-input.tsx';

const emailFormat: InputFormat = {
  clean: keptText,
  inputMode: 'email',
  label: sameLabel,
  type: 'email',
};

export function EmailField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={emailFormat} />;
}
