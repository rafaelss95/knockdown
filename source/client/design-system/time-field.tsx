import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input';
import { keptText } from '#source/client/design-system/masks';
import { sameLabel, TextInput } from '#source/client/design-system/text-input';

const MAXIMUM_TIME_LENGTH = 5;
const timeFormat: InputFormat = {
  clean: keptText,
  inputMode: 'text',
  label: sameLabel,
  maximumLength: MAXIMUM_TIME_LENGTH,
  type: 'time',
};

export function TimeField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={timeFormat} />;
}
