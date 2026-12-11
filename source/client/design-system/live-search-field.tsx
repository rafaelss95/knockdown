import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input';
import { keptText } from '#source/client/design-system/masks';
import { sameLabel, TextInput } from '#source/client/design-system/text-input';

const searchFormat: InputFormat = {
  clean: keptText,
  inputMode: 'search',
  label: sameLabel,
  type: 'search',
};

export function LiveSearchField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={searchFormat} />;
}
