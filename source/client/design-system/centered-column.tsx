import type { ReactNode } from 'react';

export function CenteredColumn(props: CenteredColumnProps): ReactNode {
  return <div className="centered-column">{props.children}</div>;
}

type CenteredColumnProps = {
  children: ReactNode;
};
