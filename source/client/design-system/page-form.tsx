import type { ReactNode } from 'react';
import type { FormSubmit } from '#source/client/forms';
import { DialogForm } from '#source/client/design-system/dialog-form';
import { Form, FormLook } from '#source/client/design-system/form';

export function PageForm(props: PageFormProps): ReactNode {
  return (
    <Form look={FormLook.PAGE} onSubmit={props.onSubmit}>
      {props.children}
      <DialogForm.Actions>{props.actions}</DialogForm.Actions>
    </Form>
  );
}

type PageFormProps = {
  actions: ReactNode;
  children: ReactNode;
  onSubmit: (event: FormSubmit) => unknown;
};
