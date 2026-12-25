import type { ReactNode } from 'react';
import type { InputFormat, LimitedFieldProps } from '#source/client/design-system/text-input';
import { keptText } from '#source/client/design-system/masks';
import { TextInput } from '#source/client/design-system/text-input';

export const textFormat: InputFormat = {
  clean: keptText,
  inputMode: 'text',
  maximumLength: null,
  type: 'text',
};

export function TextField(props: LimitedFieldProps): ReactNode {
  return <TextInput field={props} format={textFormat} />;
}
