import type { ReactNode } from 'react';
import type { FormSubmit } from '#source/client/forms.ts';
import { Box, BoxLook } from '#source/client/design-system/box.tsx';
import { Form, FormLook } from '#source/client/design-system/form.tsx';

export function PageForm(props: PageFormProps): ReactNode {
  return (
    <Form
      look={props.isPlain === true ? FormLook.PAGE : FormLook.PAGE_PANEL}
      onSubmit={props.onSubmit}
    >
      {props.children}
      <Box look={BoxLook.DIALOG_ACTIONS}>{props.actions}</Box>
    </Form>
  );
}

type PageFormProps = {
  actions: ReactNode;
  children: ReactNode;
  isPlain?: boolean | undefined;
  onSubmit: (event: FormSubmit) => unknown;
};
