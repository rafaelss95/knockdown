import type { ReactNode } from 'react';
import type { InputFormat, LimitedFieldProps } from '#source/client/design-system/text-input';
import { keptText } from '#source/client/design-system/masks';
import { sameLabel, TextInput } from '#source/client/design-system/text-input';

const linkFormat: InputFormat = {
  clean: keptText,
  inputMode: 'url',
  label: sameLabel,
  maximumLength: null,
  type: 'url',
};

export function LinkField(props: LimitedFieldProps): ReactNode {
  return <TextInput field={props} format={linkFormat} />;
}
