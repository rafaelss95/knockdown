import type { ReactNode } from 'react';

export function StatePage(props: StatePageProps): ReactNode {
  return <div className="state-page">{props.children}</div>;
}

type StatePageProps = {
  children: ReactNode;
};
