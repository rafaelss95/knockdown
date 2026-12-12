import type { ReactNode } from 'react';
import type { InputFormat, LimitedFieldProps } from '#source/client/design-system/text-input';
import { keptText } from '#source/client/design-system/masks';
import { sameLabel, TextInput } from '#source/client/design-system/text-input';

const searchFormat: InputFormat = {
  clean: keptText,
  inputMode: 'search',
  label: sameLabel,
  maximumLength: null,
  type: 'search',
};

export function LiveSearchField(props: LimitedFieldProps): ReactNode {
  return <TextInput field={props} format={searchFormat} />;
}
