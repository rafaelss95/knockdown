import type { ReactNode } from 'react';
import { copy } from '#source/client/copy';
import { FormFields } from '#source/client/features/common/form-fields';
import { screenCopy } from '#source/client/texts/screen-copy';
import { memberForm } from '#source/contract/forms';

export function AccessEmailFields(): ReactNode {
  return (
    <FormFields
      form={memberForm}
      texts={{
        email: {
          hint: screenCopy.accessEmail.emailHint,
          label: copy.account.email,
          placeholder: copy.account.emailPlaceholder,
        },
      }}
    />
  );
}
