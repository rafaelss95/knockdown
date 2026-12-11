import type { ReactNode } from 'react';

export function StatePage(props: StatePageProps): ReactNode {
  return (
    <div className="state-page" role={props.isAlert === true ? 'alert' : undefined}>
      {props.children}
    </div>
  );
}

type StatePageProps = {
  children: ReactNode;
  isAlert?: boolean | undefined;
};
