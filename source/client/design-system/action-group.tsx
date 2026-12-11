import type { ReactNode } from 'react';

export function ActionGroup(props: ActionGroupProps): ReactNode {
  return (
    <fieldset aria-label={props.label} className="action-group">
      {props.children}
    </fieldset>
  );
}

type ActionGroupProps = {
  children: ReactNode;
  label: string;
};
