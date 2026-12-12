import type { ReactNode } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/text-input';
import { keptText } from '#source/client/design-system/masks';
import { sameLabel, TextInput } from '#source/client/design-system/text-input';

const MAXIMUM_EMAIL_LENGTH = 254;
const emailFormat: InputFormat = {
  clean: keptText,
  inputMode: 'email',
  label: sameLabel,
  maximumLength: MAXIMUM_EMAIL_LENGTH,
  type: 'email',
};

export function EmailField(props: FieldProps): ReactNode {
  return <TextInput field={props} format={emailFormat} />;
}
