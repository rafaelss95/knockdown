import type { ReactNode } from 'react';
import type { FormSubmit } from '#source/client/forms';
import { DialogActions } from '#source/client/design-system/dialog';
import { Form, FormLook } from '#source/client/design-system/form';

export function PageForm(props: PageFormProps): ReactNode {
  return (
    <Form
      look={props.isPlain === true ? FormLook.PAGE : FormLook.PAGE_PANEL}
      onSubmit={props.onSubmit}
    >
      {props.children}
      <DialogActions>{props.actions}</DialogActions>
    </Form>
  );
}

type PageFormProps = {
  readonly actions: ReactNode;
  readonly children: ReactNode;
  readonly isPlain?: boolean | undefined;
  readonly onSubmit: (event: FormSubmit) => unknown;
};
