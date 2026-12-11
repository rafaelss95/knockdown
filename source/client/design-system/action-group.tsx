import type { ReactNode } from 'react';

export function ActionGroup(props: ActionGroupProps): ReactNode {
  return (
    <fieldset aria-label={props.label} className="action-group">
      {props.children}
    </fieldset>
  );
}

export function RowActions(props: RowActionsProps): ReactNode {
  return <span className="row-actions">{props.children}</span>;
}

type RowActionsProps = {
  children: ReactNode;
};

type ActionGroupProps = {
  children: ReactNode;
  label: string;
};
