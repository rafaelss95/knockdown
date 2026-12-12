import type { ReactNode } from 'react';
import type { FormSubmit } from '#source/client/forms';
import { DialogForm } from '#source/client/design-system/dialog';
import { Form, FormLook } from '#source/client/design-system/form';

export function PageForm(props: PageFormProps): ReactNode {
  return (
    <Form
      look={props.isPlain === true ? FormLook.PAGE : FormLook.PAGE_PANEL}
      onSubmit={props.onSubmit}
    >
      {props.children}
      <DialogForm.Actions>{props.actions}</DialogForm.Actions>
    </Form>
  );
}

type PageFormProps = {
  actions: ReactNode;
  children: ReactNode;
  isPlain?: boolean | undefined;
  onSubmit: (event: FormSubmit) => unknown;
};
