import type { FormEvent, ReactNode } from 'react';
import { FormBusy, FormScope } from '#source/client/design-system/form-scope';
import '#source/client/design-system/form.css';

export enum FormLook {
  DIALOG = 'dialog',
  INLINE = 'inline',
  PAGE = 'page',
  PAGE_PANEL = 'page-panel',
  SHEET = 'sheet',
}

export enum GroupLook {
  ACTIONS = 'actions',
  CHOICES = 'choices',
  FIELDS = 'fields',
  VIEWS = 'views',
}

export function Form(props: FormProps): ReactNode {
  return (
    <form
      aria-busy={props.isBusy === true ? 'true' : undefined}
      className="form"
      data-look={props.look}
      onChange={props.onEdit}
      onInput={props.onEdit}
      onSubmit={(event) => {
        props.onSubmit(event);
      }}
    >
      <FormScope value>
        <FormBusy value={props.isBusy === true}>{props.children}</FormBusy>
      </FormScope>
    </form>
  );
}

export function Group(props: GroupProps): ReactNode {
  return (
    <fieldset aria-label={props.label} className="group" data-look={props.look}>
      {props.legend == null ? null : <legend className="group-legend">{props.legend}</legend>}
      {props.children}
    </fieldset>
  );
}

type FormProps = {
  readonly children: ReactNode;
  readonly isBusy?: boolean | undefined;
  readonly look: FormLook;
  readonly onEdit?: ((event: FormEvent<HTMLFormElement>) => void) | undefined;
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => unknown;
};

type GroupProps = {
  readonly children: ReactNode;
  readonly label?: string | undefined;
  readonly legend?: ReactNode;
  readonly look: GroupLook;
};
