import type { ReactNode } from 'react';
import { copy } from '#source/client/copy';
import { TextField } from '#source/client/design-system/text-field';

export function NameFields(props: NameFieldsProps): ReactNode {
  return (
    <TextField
      autoComplete="nickname"
      defaultValue={props.displayName}
      hint={copy.account.nameHint}
      isRequired
      label={copy.account.name}
      name="displayName"
    />
  );
}

type NameFieldsProps = { displayName: string };
