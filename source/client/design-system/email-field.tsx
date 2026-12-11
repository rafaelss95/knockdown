import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input';
import { keptText } from '#source/client/design-system/masks';
import { sameLabel, TextInput } from '#source/client/design-system/text-input';

const emailFormat: InputFormat = {
  clean: keptText,
  inputMode: 'email',
  label: sameLabel,
  type: 'email',
};

export function EmailField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={emailFormat} />;
}
