import type { ReactNode } from 'react';
import type { FormSubmit } from '#source/client/forms.ts';

export function PageForm(props: PageFormProps): ReactNode {
  return (
    <form
      className={props.isPlain === true ? 'form-page' : 'panel form-page'}
      onSubmit={props.onSubmit}
    >
      {props.children}
      <div className="dialog-actions">{props.actions}</div>
    </form>
  );
}

type PageFormProps = {
  actions: ReactNode;
  children: ReactNode;
  isPlain?: boolean | undefined;
  onSubmit: (event: FormSubmit) => unknown;
};
