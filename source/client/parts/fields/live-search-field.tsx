import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/parts/fields/text-input.tsx';
import { keptText } from '#source/client/parts/fields/masks.ts';
import { sameLabel, TextInput } from '#source/client/parts/fields/text-input.tsx';

const searchFormat: InputFormat = {
  clean: keptText,
  inputMode: 'search',
  label: sameLabel,
  type: 'search',
};

export function LiveSearchField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={searchFormat} />;
}
