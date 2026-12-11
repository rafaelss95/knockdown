import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input';
import { keptText } from '#source/client/design-system/masks';
import { sameLabel, TextInput } from '#source/client/design-system/text-input';

const linkFormat: InputFormat = {
  clean: keptText,
  inputMode: 'url',
  label: sameLabel,
  type: 'url',
};

export function LinkField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={linkFormat} />;
}
